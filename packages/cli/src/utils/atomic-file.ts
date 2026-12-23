import * as fs from "node:fs";
import * as path from "node:path";

export interface AtomicWriteOptions {
	mode?: number;
}

export function writeFileAtomic(
	filePath: string,
	content: string,
	options: AtomicWriteOptions = {},
): void {
	const dir = path.dirname(filePath);
	fs.mkdirSync(dir, { recursive: true });

	let mode = options.mode;
	if (mode === undefined) {
		try {
			mode = fs.statSync(filePath).mode & 0o777;
		} catch {
			mode = 0o644;
		}
	}

	const tempPath = path.join(
		dir,
		`.${path.basename(filePath)}.${process.pid}.${Date.now()}.tmp`,
	);
	try {
		fs.writeFileSync(tempPath, content, { mode });
		fs.renameSync(tempPath, filePath);
	} catch (error) {
		try {
			fs.rmSync(tempPath, { force: true });
		} catch {}
		throw error;
	}
}
