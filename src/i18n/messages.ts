import { messagesShared } from "./messages-shared";
import { messagesRecipes } from "./messages-recipes";
import { messagesSettings } from "./messages-settings";
import { messagesDiscover } from "./messages-discover";
import { messagesSuggest } from "./messages-suggest";
import { messagesMain } from "./messages-main";
import { messagesCore } from "./messages-core";

export const messages: Record<"ja" | "ko", Record<string, string>> = {
  ja: { ...messagesSettings.ja, ...messagesRecipes.ja, ...messagesDiscover.ja, ...messagesSuggest.ja, ...messagesMain.ja, ...messagesCore.ja, ...messagesShared.ja },
  ko: { ...messagesSettings.ko, ...messagesRecipes.ko, ...messagesDiscover.ko, ...messagesSuggest.ko, ...messagesMain.ko, ...messagesCore.ko, ...messagesShared.ko },
};
