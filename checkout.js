// Demo "checkout service" whose behaviour is controlled by a flag created via the Unleash MCP.
import { initialize } from 'unleash-client';

const FLAG = 'checkout-new-payment-flow';
const unleash = initialize({
  url: process.env.UNLEASH_URL,
  appName: 'checkout-service',
  customHeaders: { Authorization: process.env.UNLEASH_CLIENT_TOKEN },
  refreshInterval: 5000,
});

function checkout(userId) {
  return unleash.isEnabled(FLAG, { userId }) ? 'new-payment-provider' : 'legacy-stripe';
}

unleash.on('error', console.error);
unleash.on('synchronized', () => {
  const report = () => {
    const users = Array.from({ length: 1000 }, (_, i) => `user-${i}`);
    const onNew = users.filter((u) => checkout(u) === 'new-payment-provider').length;
    console.log(`[${new Date().toLocaleTimeString()}] ${FLAG}: ${onNew}/1000 users on new flow (${onNew / 10}%)` +
      ` | user-42 -> ${checkout('user-42')}`);
  };
  report();
  if (process.argv.includes('--once')) { unleash.destroy(); return; }
  setInterval(report, 5000); // keep watching: change rollout via MCP and see it here live
});
