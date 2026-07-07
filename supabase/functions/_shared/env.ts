export function env(name: string): string | undefined {
  return Deno.env.get(name);
}

export function requireEnv(name: string): string {
  const v = Deno.env.get(name);
  if (!v) throw new Error(`missing required env: ${name}`);
  return v;
}
