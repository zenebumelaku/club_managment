import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../db/client';
import { authenticate } from '../../middleware/authenticate';
import { authorize, requireAdmin } from '../../middleware/authorize';
import { validateRequest } from '../../middleware/validateRequest';
import { asyncHandler } from '../../utils/asyncHandler';
import { auditContext, recordAudit } from '../../utils/audit';
import { sendSuccess, paginationQuerySchema, buildPaginationMeta } from '../../utils/apiResponse';
import { ApiError } from '../../utils/errors';

const router=Router(); router.use(authenticate);
const idSchema=z.object({id:z.string().uuid()});
const createSchema=z.object({eventId:z.string().uuid().optional(),clubId:z.string().uuid().optional(),item:z.string().trim().min(1).max(160),details:z.string().trim().max(2000).optional(),quantity:z.number().int().positive().max(10000).default(1)}).strict().refine(v=>Boolean(v.eventId)!==Boolean(v.clubId),'Provide exactly one of eventId or clubId');
const decisionSchema=z.object({decision:z.enum(['approve','reject']),note:z.string().trim().max(1000).optional()}).strict();
router.get('/requests',requireAdmin,validateRequest({query:paginationQuerySchema}),asyncHandler(async(req,res)=>{const q=req.query as any;const [items,total]=await Promise.all([prisma.facilityRequest.findMany({include:{event:true,club:true,requestedBy:{select:{id:true,name:true,email:true}}},orderBy:{createdAt:'desc'},skip:(q.page-1)*q.pageSize,take:q.pageSize}),prisma.facilityRequest.count()]);sendSuccess(res,items,{message:'Facility requests retrieved',meta:buildPaginationMeta(q.page,q.pageSize,total)});}));
router.post('/requests',authorize('officer'),validateRequest({body:createSchema}),asyncHandler(async(req,res)=>{const b=req.body as z.infer<typeof createSchema>;const clubId=b.eventId?(await prisma.event.findUnique({where:{id:b.eventId},select:{clubId:true,createdById:true,status:true}}))?.clubId:b.clubId;if(!clubId)throw ApiError.notFound('Event or club not found');const club=await prisma.club.findUnique({where:{id:clubId},select:{id:true,status:true}});const officer=club?await prisma.clubOfficer.findFirst({where:{clubId,userId:req.user!.id,endedAt:null},select:{id:true}}):null;if(!club||!officer)throw ApiError.forbidden('You are not an officer of this club');if(club.status==='Suspended')throw ApiError.forbidden('Suspended clubs cannot request facilities');if(b.eventId){const ev=await prisma.event.findUnique({where:{id:b.eventId}});if(!ev||ev.clubId!==clubId)throw ApiError.badRequest('Event does not belong to club');}const item=await prisma.facilityRequest.create({data:{...b,clubId,requestedById:req.user!.id}});await recordAudit({...auditContext(req),action:'facility.request',entityType:'FacilityRequest',entityId:item.id});sendSuccess(res,item,{statusCode:201,message:'Facility request created'});}));
router.patch('/requests/:id/decision',requireAdmin,validateRequest({params:idSchema,body:decisionSchema}),asyncHandler(async(req,res)=>{const existing=await prisma.facilityRequest.findUnique({where:{id:req.params.id}});if(!existing)throw ApiError.notFound('Facility request not found');if(existing.status!=='Pending')throw ApiError.conflict('Request has already been decided');const b=req.body as z.infer<typeof decisionSchema>;const item=await prisma.facilityRequest.update({where:{id:existing.id},data:{status:b.decision==='approve'?'Approved':'Rejected',decisionNote:b.note??null,decidedById:req.user!.id}});await recordAudit({...auditContext(req),action:`facility.${b.decision}`,entityType:'FacilityRequest',entityId:item.id});sendSuccess(res,item,{message:'Facility request decision recorded'});}));
export default router;
