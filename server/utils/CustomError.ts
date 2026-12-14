export enum ErrorCode {
  COMMAND_ERROR = 'COMMAND_ERROR',
}

export type CustomErrorOptions = ErrorOptions & {
  message?: string;
};

class CustomError extends Error {
  code: ErrorCode;
  humanMessage?: string;

  constructor(code: ErrorCode, humanMessage?: string, options?: CustomErrorOptions) {
    super(options?.message ?? humanMessage ?? code, options);

    this.code = code;
    this.humanMessage = humanMessage;
  }
}

export default CustomError;
