import { readFile } from 'fs/promises';
import path from 'path';
import { parse } from 'csv-parse/sync';
import {
  RegistrarProviderError,
  registrarStudentSchema,
  type RegistrarProvider,
  type RegistrarStudent,
} from './registrar.schema';

// Resolves to backend/prisma/sample-registrar.csv from both src/ (tsx) and dist/ (compiled).
const DEFAULT_CSV_PATH = path.resolve(__dirname, '../../../prisma/sample-registrar.csv');

/**
 * Reads registrar data from a local CSV file. Expected header:
 *   studentId,fullName,department,status,email
 * status is one of Enrolled | Graduated | Withdrawn (case-insensitive).
 */
export class CsvRegistrarProvider implements RegistrarProvider {
  readonly name = 'csv';

  constructor(private readonly filePath: string = DEFAULT_CSV_PATH) {}

  async fetchStudents(): Promise<RegistrarStudent[]> {
    let raw: string;
    try {
      raw = await readFile(this.filePath, 'utf8');
    } catch {
      throw new RegistrarProviderError(`Registrar CSV file could not be read: ${path.basename(this.filePath)}`);
    }

    let rows: Record<string, string>[];
    try {
      rows = parse(raw, { columns: true, skip_empty_lines: true, trim: true, bom: true }) as Record<string, string>[];
    } catch {
      throw new RegistrarProviderError('Registrar CSV file is malformed');
    }

    const students: RegistrarStudent[] = [];
    const seen = new Set<string>();
    const problems: string[] = [];

    rows.forEach((row, i) => {
      const line = i + 2; // +1 header, +1 for 1-based
      const parsed = registrarStudentSchema.safeParse(row);
      if (!parsed.success) {
        problems.push(`row ${line}: ${parsed.error.issues.map((x) => `${x.path.join('.')} ${x.message}`).join('; ')}`);
        return;
      }
      if (seen.has(parsed.data.studentId)) {
        problems.push(`row ${line}: duplicate studentId ${parsed.data.studentId}`);
        return;
      }
      seen.add(parsed.data.studentId);
      students.push(parsed.data);
    });

    if (problems.length > 0) {
      throw new RegistrarProviderError(`Registrar CSV has invalid data (${problems.slice(0, 5).join(' | ')})`);
    }
    return students;
  }
}
