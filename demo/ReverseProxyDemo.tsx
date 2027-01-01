import { useState } from "react";
import {
  CertificateList,
  ProxyRoutes,
  RateLimitEditor,
  UpstreamEditor,
  type Certificate,
  type ProxyRoute,
  type RateLimit,
  type Upstream,
} from "../src";

const DAY = 86_400_000;
const wait = () => new Promise((done) => setTimeout(done, 700));

const route = (
  id: string,
  host: string,
  path: string,
  upstream: string,
  more: Partial<ProxyRoute> = {},
): ProxyRoute => ({
  id,
  host,
  path,
  upstream,
  enabled: true,
  tls: true,
  forceHttps: true,
  websockets: false,
  stripPrefix: false,
  state: "up",
  ...more,
});

const initialRoutes = [
  route("1", "app.example.com", "/", "web"),
  route("2", "app.example.com", "/api", "api", { stripPrefix: true }),
  route("3", "ws.example.com", "/", "api", {
    websockets: true,
    state: "degraded",
  }),
  route("4", "old.example.com", "/", "10.0.0.9:8000", {
    tls: false,
    forceHttps: false,
    state: "down",
  }),
  route("5", "*.preview.example.com", "/", "web", { enabled: false }),
];

const initialUpstream: Upstream = {
  name: "api",
  balancing: "round-robin",
  healthPath: "/health",
  backends: [
    { id: "a", address: "10.0.0.5:3000", weight: 3, enabled: true, state: "up" },
    { id: "b", address: "10.0.0.6:3000", weight: 1, enabled: true, state: "up" },
    {
      id: "c",
      address: "10.0.0.7:3000",
      weight: 1,
      enabled: true,
      backup: true,
      state: "unknown",
    },
  ],
};

const initialLimits: RateLimit[] = [
  {
    id: "1",
    path: "/api",
    requests: 100,
    per: "minute",
    burst: 20,
    by: "ip",
    enabled: true,
  },
  {
    id: "2",
    path: "/api/login",
    requests: 5,
    per: "minute",
    burst: 0,
    by: "ip",
    enabled: true,
  },
];

const initialCertificates = (): Certificate[] => {
  const now = Date.now();
  return [
    {
      id: "1",
      domain: "app.example.com",
      issuer: "Example CA",
      expiresAt: now + 71 * DAY,
      autoRenew: true,
    },
    {
      id: "2",
      domain: "ws.example.com",
      issuer: "Example CA",
      expiresAt: now + 9 * DAY,
      autoRenew: false,
    },
    {
      id: "3",
      domain: "shop.example.com",
      issuer: "Example CA",
      expiresAt: now - 2 * DAY,
      autoRenew: true,
      error: "DNS record for the challenge was not found",
    },
  ];
};

export function ReverseProxyDemo() {
  const [routes, setRoutes] = useState(initialRoutes);
  const [upstream, setUpstream] = useState(initialUpstream);
  const [limits, setLimits] = useState(initialLimits);
  const [certificates, setCertificates] = useState(initialCertificates);
  const certificate = (id: string, patch: Partial<Certificate>) =>
    setCertificates((list) =>
      list.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    );

  return (
    <div className="space-y-3">
      <ProxyRoutes
        routes={routes}
        upstreams={["web", "api"]}
        onSave={async (next) => {
          await wait();
          setRoutes((list) =>
            next.id
              ? list.map((r) => (r.id === next.id ? next : r))
              : [...list, { ...next, id: crypto.randomUUID() }],
          );
        }}
        onToggle={(id, enabled) =>
          setRoutes((list) =>
            list.map((r) => (r.id === id ? { ...r, enabled } : r)),
          )
        }
        onDelete={async (id) => {
          await wait();
          setRoutes((list) => list.filter((r) => r.id !== id));
        }}
      />
      <div className="grid items-start gap-3 @4xl:grid-cols-2">
        <UpstreamEditor value={upstream} onChange={setUpstream} />
        <RateLimitEditor value={limits} onChange={setLimits} />
      </div>
      <CertificateList
        certificates={certificates}
        onRenew={async (id) => {
          await wait();
          certificate(id, {
            expiresAt: Date.now() + 90 * DAY,
            error: undefined,
          });
        }}
        onAutoRenew={(id, autoRenew) => certificate(id, { autoRenew })}
      />
    </div>
  );
}
