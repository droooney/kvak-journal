interface Window {
  Telegram: {
    Login: {
      auth: (
        options: {
          client_id: number;
          scope: ('profile' | 'phone' | 'write')[];
          lang?: string;
          nonce?: string;
        },
        callback: (callbackData: unknown) => void,
      ) => void;
    };
  };
}
