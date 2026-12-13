// Types for the three BiDi modules the trial imports. selenium-webdriver
// ships them as JavaScript only, and @types/selenium-webdriver 4.35.7
// has none for them (13 December 2026), so TypeScript refused the imports
declare module "selenium-webdriver/bidi/interceptPhase.js" {
  export const InterceptPhase: {
    BEFORE_REQUEST_SENT: "beforeRequestSent";
    RESPONSE_STARTED: "responseStarted";
    AUTH_REQUIRED: "authRequired";
  };
}

declare module "selenium-webdriver/bidi/provideResponseParameters.js" {
  export class ProvideResponseParameters {
    constructor(requestId: string);
    statusCode(code: number): ProvideResponseParameters;
  }
}

declare module "selenium-webdriver/bidi/network.js" {
  import { type WebDriver } from "selenium-webdriver";
  import { type AddInterceptParameters } from "selenium-webdriver/bidi/addInterceptParameters.js";
  import { type ProvideResponseParameters } from "selenium-webdriver/bidi/provideResponseParameters.js";

  type BeforeRequestSent = { request: { request: string; url: string } };
  type NetworkModule = {
    addIntercept(parameters: AddInterceptParameters): Promise<string>;
    beforeRequestSent(
      callback: (event: BeforeRequestSent) => Promise<void>,
    ): Promise<void>;
    provideResponse(parameters: ProvideResponseParameters): Promise<void>;
  };
  export function Network(driver: WebDriver): Promise<NetworkModule>;
}
