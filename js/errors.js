// Errors that the screen shows to the user. The code is translated by the UI; params fill in the numbers.
export class AppError extends Error {
  constructor(code, params = {}) {
    super(code);
    this.code = code;
    this.params = params;
  }
}
