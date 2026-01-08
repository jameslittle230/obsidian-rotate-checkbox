import { App, Editor, Plugin, PluginSettingTab, Setting } from "obsidian";

// Define types
type ListMarker = "-" | "*";

interface RotateCheckboxSettings {
	// Additional single characters to cycle through (beyond the default: unchecked, x, -)
	additionalCheckboxChars: string[];
}

const DEFAULT_SETTINGS: RotateCheckboxSettings = {
	additionalCheckboxChars: [],
};

// Default checkbox characters that are always included
const DEFAULT_CHECKBOX_CHARS = [" ", "x", "-"];

export default class RotateCheckboxPlugin extends Plugin {
	settings: RotateCheckboxSettings;

	async onload() {
		await this.loadSettings();

		// Add settings tab
		this.addSettingTab(new RotateCheckboxSettingTab(this.app, this));

		// Add command to cycle forward through states
		this.addCommand({
			id: "rotate-checkbox-forward",
			name: "Cycle bullet/checkbox forward",
			editorCallback: (editor: Editor) => {
				this.cycleState(editor, 1);
			},
		});

		// Add command to cycle backward through states
		this.addCommand({
			id: "rotate-checkbox-backward",
			name: "Cycle bullet/checkbox backward",
			editorCallback: (editor: Editor) => {
				this.cycleState(editor, -1);
			},
		});
	}

	onunload() {}

	async loadSettings() {
		this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
	}

	async saveSettings() {
		await this.saveData(this.settings);
	}

	/**
	 * Get the full list of checkbox characters in order
	 * Order: unchecked ( ), checked (x), canceled (-), then additional custom chars
	 */
	getCheckboxChars(): string[] {
		return [...DEFAULT_CHECKBOX_CHARS, ...this.settings.additionalCheckboxChars];
	}

	/**
	 * Build a regex pattern to match any checkbox character
	 */
	buildCheckboxPattern(): RegExp {
		const chars = this.getCheckboxChars();
		// Escape special regex characters (including - which is special in character classes)
		const escaped = chars.map(c => c.replace(/[.*+?^${}()|[\]\\-]/g, "\\$&")).join("");
		// Match: indent, marker (- or *), space, [char], optional space, content
		return new RegExp(`^(\\s*)([-*]) \\[([${escaped}])\\]( ?)(.*)$`);
	}

	/**
	 * Detect the current state of a line
	 * Returns: { type: "bullet" | "checkbox", indent, marker, checkboxChar?, content }
	 */
	detectState(line: string): {
		type: "bullet" | "checkbox";
		indent: string;
		marker: ListMarker;
		checkboxChar?: string;
		content: string;
	} | null {
		// First try to match checkbox pattern
		const checkboxPattern = this.buildCheckboxPattern();
		const checkboxMatch = line.match(checkboxPattern);
		if (checkboxMatch) {
			return {
				type: "checkbox",
				indent: checkboxMatch[1],
				marker: checkboxMatch[2] as ListMarker,
				checkboxChar: checkboxMatch[3],
				content: checkboxMatch[5],
			};
		}

		// Try to match plain bullet (- or * optionally followed by space and content)
		const bulletPattern = /^(\s*)([-*])( ?)(.*)$/;
		const bulletMatch = line.match(bulletPattern);
		if (bulletMatch) {
			// Make sure it's not a malformed checkbox
			const content = bulletMatch[4];
			if (/^\[.\]/.test(content)) {
				return null; // Malformed checkbox, skip
			}
			return {
				type: "bullet",
				indent: bulletMatch[1],
				marker: bulletMatch[2] as ListMarker,
				content: bulletMatch[4],
			};
		}

		return null;
	}

	/**
	 * Convert a line to bullet state
	 */
	toBullet(indent: string, marker: ListMarker, content: string): string {
		return content ? `${indent}${marker} ${content}` : `${indent}${marker}`;
	}

	/**
	 * Convert a line to checkbox state with given char
	 */
	toCheckbox(indent: string, marker: ListMarker, char: string, content: string): string {
		return content ? `${indent}${marker} [${char}] ${content}` : `${indent}${marker} [${char}]`;
	}

	/**
	 * Cycle the state of the current line(s)
	 * - Plain text -> bullet (first invocation adds list marker)
	 * - Then cycles: bullet -> [ ] -> [x] -> [-] -> [custom1] -> ... -> bullet -> ...
	 */
	cycleState(editor: Editor, direction: 1 | -1) {
		const selections = editor.listSelections();
		const checkboxChars = this.getCheckboxChars();

		// Get all unique line numbers from selections
		const lineNumbers = new Set<number>();
		for (const selection of selections) {
			const startLine = Math.min(selection.anchor.line, selection.head.line);
			const endLine = Math.max(selection.anchor.line, selection.head.line);
			for (let i = startLine; i <= endLine; i++) {
				lineNumbers.add(i);
			}
		}

		// Process each line
		const sortedLines = Array.from(lineNumbers).sort((a, b) => a - b);

		for (const lineNum of sortedLines) {
			const line = editor.getLine(lineNum);
			const detected = this.detectState(line);

			if (!detected) {
				// Line doesn't have a bullet/checkbox, add a bullet with default marker
				const indent = line.match(/^(\s*)/)?.[1] || "";
				const content = line.replace(/^\s*/, "");
				editor.setLine(lineNum, `${indent}- ${content}`);
				continue;
			}

			const { type, indent, marker, checkboxChar, content } = detected;

			// Build the cycle: "bullet", then each checkbox char
			// Index 0 = bullet, index 1 = first checkbox char, etc.
			const totalStates = 1 + checkboxChars.length;

			let currentIndex: number;
			if (type === "bullet") {
				currentIndex = 0;
			} else {
				// Find which checkbox char this is
				const charIndex = checkboxChars.indexOf(checkboxChar!);
				currentIndex = charIndex >= 0 ? 1 + charIndex : 0;
			}

			// Calculate next index
			const newIndex = (currentIndex + direction + totalStates) % totalStates;

			// Convert to new state
			let newLine: string;
			if (newIndex === 0) {
				newLine = this.toBullet(indent, marker, content);
			} else {
				const newChar = checkboxChars[newIndex - 1];
				newLine = this.toCheckbox(indent, marker, newChar, content);
			}

			editor.setLine(lineNum, newLine);
		}
	}
}

class RotateCheckboxSettingTab extends PluginSettingTab {
	plugin: RotateCheckboxPlugin;

	constructor(app: App, plugin: RotateCheckboxPlugin) {
		super(app, plugin);
		this.plugin = plugin;
	}

	display(): void {
		const { containerEl } = this;
		containerEl.empty();

		containerEl.createEl("h2", { text: "Rotate Checkbox Settings" });

		containerEl.createEl("p", {
			text: "Plain text → bullet, then cycles: bullet → [ ] → [x] → [-] → bullet → ...",
		});
		containerEl.createEl("p", {
			text: "Add additional checkbox characters below to extend the cycle.",
		});

		new Setting(containerEl)
			.setName("Additional checkbox characters")
			.setDesc("Enter single characters separated by spaces (e.g., ? > ! /)")
			.addText((text) =>
				text
					.setPlaceholder("? > ! /")
					.setValue(this.plugin.settings.additionalCheckboxChars.join(" "))
					.onChange(async (value) => {
						// Parse input: split by spaces, filter to single chars
						const chars = value
							.split(/\s+/)
							.filter((c) => c.length === 1 && !DEFAULT_CHECKBOX_CHARS.includes(c));
						this.plugin.settings.additionalCheckboxChars = chars;
						await this.plugin.saveSettings();
					})
			);

		// Show current cycle preview
		const previewEl = containerEl.createEl("div", { cls: "setting-item" });
		previewEl.createEl("div", {
			cls: "setting-item-info",
		});
		const descEl = previewEl.createEl("div", { cls: "setting-item-description" });

		const allChars = this.plugin.getCheckboxChars();
		const cyclePreview = ["bullet", ...allChars.map((c) => `[${c}]`)].join(" → ") + " → bullet → ...";
		descEl.createEl("strong", { text: "Current cycle: " });
		descEl.createEl("span", { text: cyclePreview });
	}
}
