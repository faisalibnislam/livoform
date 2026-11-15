/** A bounded LRU for custom-domain lookups, including unknown hosts. */
export class HostCache<T> {
  private entries = new Map<string, T>();

  constructor(private readonly limit = 256) {}

  get(host: string): T | undefined {
    const value = this.entries.get(host);
    if (value !== undefined) {
      this.entries.delete(host);
      this.entries.set(host, value);
    }
    return value;
  }

  set(host: string, value: T) {
    this.entries.delete(host);
    this.entries.set(host, value);
    if (this.entries.size > this.limit) {
      this.entries.delete(this.entries.keys().next().value!);
    }
  }
}
