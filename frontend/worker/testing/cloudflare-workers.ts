/** Stands in for the `cloudflare:workers` module outside the Workers runtime. */
export class DurableObject<Env> {
  constructor(
    protected readonly ctx: DurableObjectState,
    protected readonly env: Env,
  ) {}
}
