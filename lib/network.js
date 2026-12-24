const IPV6_GROUPS = 8;
const NETWORK_GROUPS = 4;
const MAPPED_IPV4 = /^::ffff:(\d+(?:\.\d+){3})$/i;

const toGroups = (text) => (text ? text.split(':') : []);

/** Completa os zeros que "::" abrevia. */
function expandIpv6(ip) {
  const [start, end] = ip.split('::').map(toGroups);
  if (!end) return start;
  const missing = Math.max(0, IPV6_GROUPS - start.length - end.length);
  return [...start, ...Array(missing).fill('0'), ...end];
}

/** Em IPv6, uma pessoa recebe um bloco inteiro de endereços: conta o bloco, não o endereço. */
export function toNetwork(ip) {
  const [, ipv4] = MAPPED_IPV4.exec(ip) ?? [];
  if (ipv4) return ipv4;
  if (!ip.includes(':')) return ip;
  return expandIpv6(ip)
    .slice(0, NETWORK_GROUPS)
    .map((group) => parseInt(group, 16).toString(16))
    .join(':');
}
