// The slice of jsdom these tests use. jsdom ships no types and @types/jsdom is
// not a dependency; this keeps the type check honest without adding one.
declare module 'jsdom' {
  export class JSDOM {
    constructor(html: string);
    readonly window: Window & typeof globalThis;
  }
}
