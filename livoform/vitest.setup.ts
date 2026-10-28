import { resolver } from "./convex/model/publicUrl";

// Tests replace fetch with their own stand-ins, so names are not looked up
// over the network: every name points to a public address unless a test
// says otherwise.
resolver.lookup = async (_host, type) => (type === "A" ? ["93.184.216.34"] : []);
