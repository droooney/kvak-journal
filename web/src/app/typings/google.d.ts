class PromptMomentNotification {
  isSkippedMoment(): boolean;
}

interface Window {
  google: {
    accounts: {
      id: {
        initialize: (options: { client_id: string; callback: (callbackData: unknown) => void }) => void;
        prompt: (callback?: (notification: PromptMomentNotification) => unknown) => void;
      };
    };
  };
}
