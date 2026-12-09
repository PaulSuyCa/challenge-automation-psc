export type DemoScenario = '@invoice' | '@stripe-checkout' | '@payment';
type Environment = Readonly<Record<string, string | undefined>>;
export function prepareDemoExecution(args: string[], allowDemoBooking?: string): {
  args: string[];
  scenario: DemoScenario | '';
};
export function isDemoScenarioAuthorized(env: Environment, scenario: DemoScenario): boolean;
export function assertDemoOrigin(url: string, env: Environment, allowedScenarios: readonly DemoScenario[]): void;
