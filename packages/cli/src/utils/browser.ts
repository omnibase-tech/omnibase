import { spawn } from "node:child_process";

function browserCommand(url: string): [string, string[]] {
	switch (process.platform) {
		case "darwin":
			return ["open", [url]];
		case "win32":
			return ["rundll32", ["url.dll,FileProtocolHandler", url]];
		default:
			return ["xdg-open", [url]];
	}
}

export function openBrowser(url: string): void {
	const [command, args] = browserCommand(url);
	try {
		const child = spawn(command, args, { detached: true, stdio: "ignore" });
		child.on("error", () => {});
		child.unref();
	} catch {}
}
