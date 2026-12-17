import { Container, getContainer } from "@cloudflare/containers";

export class CliniqContainer extends Container {
  defaultPort = 8080;
  sleepAfter = "10m";
}

export default {
  async fetch(request, env) {
    const container = getContainer(env.CLINIQ_CONTAINER);
    return await container.fetch(request);
  },
};
