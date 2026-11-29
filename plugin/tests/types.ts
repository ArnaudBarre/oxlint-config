import type { Options } from "@oxlint/plugins";

export type Cases<MessageId extends string = string> = {
  valid: { name: string; code: string; fileName?: string; options?: Options }[];
  invalid: {
    name: string;
    code: string;
    fileName?: string;
    options?: Options;
    errorId?: MessageId | MessageId[];
    fixOutput?: string;
    suggestionOutput?: string;
    // 1-based like editors, applied to every error
    errorLoc?: {
      line: number;
      column: number;
      endLine: number;
      endColumn: number;
    };
  }[];
};
