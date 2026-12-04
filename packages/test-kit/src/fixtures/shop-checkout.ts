import { type Span, type Trace, asSpanId, asTraceId } from '@request-cinema/trace-model';
import { BASE_TIME, MS } from './time.js';

/**
 * Realistic E-Commerce Checkout Trace:
 * API Gateway -> Auth Check -> Order Service (Postgres INSERT, Kafka Emit) -> Stripe Payment Client -> Kafka Fulfillment Worker
 */
export function shopCheckoutFixture(): Trace {
  const traceId = asTraceId('tr-shop-checkout-001');
  const sGateway = asSpanId('sp-gateway');
  const sAuth = asSpanId('sp-auth');
  const sOrder = asSpanId('sp-order');
  const sDb = asSpanId('sp-postgres-insert');
  const sKafkaPub = asSpanId('sp-kafka-produce');
  const sPayment = asSpanId('sp-payment');
  const sStripe = asSpanId('sp-stripe-http');
  const sKafkaSub = asSpanId('sp-kafka-consume');

  const spans: Span[] = [
    {
      traceId,
      spanId: sGateway,
      parentId: null,
      service: 'api-gateway',
      name: 'POST /v1/checkout',
      kind: 'server',
      startNs: BASE_TIME,
      endNs: BASE_TIME + 250n * MS,
      status: 'ok',
      attributes: {
        'http.method': 'POST',
        'http.route': '/v1/checkout',
        'http.status_code': 200,
        'user.id': 'usr_94827',
      },
      events: [{ name: 'request_headers_parsed', timeNs: BASE_TIME + 2n * MS }],
      links: [],
      code: { file: 'src/routes/checkout.ts', function: 'handleCheckout', line: 42 },
      repairs: [],
    },
    {
      traceId,
      spanId: sAuth,
      parentId: sGateway,
      service: 'auth-service',
      name: 'RPC ValidateSession',
      kind: 'server',
      startNs: BASE_TIME + 5n * MS,
      endNs: BASE_TIME + 25n * MS,
      status: 'ok',
      attributes: { 'rpc.system': 'grpc', 'auth.type': 'jwt' },
      events: [],
      links: [],
      code: { file: 'services/auth/session.go', function: 'ValidateToken', line: 88 },
      repairs: [],
    },
    {
      traceId,
      spanId: sOrder,
      parentId: sGateway,
      service: 'order-service',
      name: 'CreateOrder',
      kind: 'internal',
      startNs: BASE_TIME + 30n * MS,
      endNs: BASE_TIME + 240n * MS,
      status: 'ok',
      attributes: { 'order.id': 'ord_83921', 'order.total_usd': 149.99 },
      events: [],
      links: [],
      code: { file: 'src/domain/orders.ts', function: 'createOrder', line: 110 },
      repairs: [],
    },
    {
      traceId,
      spanId: sDb,
      parentId: sOrder,
      service: 'postgres-db',
      name: 'INSERT INTO orders',
      kind: 'client',
      startNs: BASE_TIME + 35n * MS,
      endNs: BASE_TIME + 95n * MS, // 60ms DB insert
      status: 'ok',
      attributes: {
        'db.system': 'postgresql',
        'db.statement': 'INSERT INTO orders (id, user_id, amount) VALUES ($1, $2, $3)',
        'db.operation': 'INSERT',
      },
      events: [],
      links: [],
      repairs: [],
    },
    {
      traceId,
      spanId: sPayment,
      parentId: sOrder,
      service: 'payment-service',
      name: 'ProcessPayment',
      kind: 'internal',
      startNs: BASE_TIME + 100n * MS,
      endNs: BASE_TIME + 210n * MS,
      status: 'ok',
      attributes: { 'payment.provider': 'stripe' },
      events: [],
      links: [],
      code: { file: 'src/payment/processor.ts', function: 'charge', line: 65 },
      repairs: [],
    },
    {
      traceId,
      spanId: sStripe,
      parentId: sPayment,
      service: 'payment-service',
      name: 'HTTPS POST api.stripe.com/v1/charges',
      kind: 'client',
      startNs: BASE_TIME + 105n * MS,
      endNs: BASE_TIME + 205n * MS, // 100ms external network call
      status: 'ok',
      attributes: { 'http.url': 'https://api.stripe.com/v1/charges', 'http.status_code': 200 },
      events: [],
      links: [],
      repairs: [],
    },
    {
      traceId,
      spanId: sKafkaPub,
      parentId: sOrder,
      service: 'kafka-broker',
      name: 'PUBLISH orders.created',
      kind: 'producer',
      startNs: BASE_TIME + 215n * MS,
      endNs: BASE_TIME + 235n * MS,
      status: 'ok',
      attributes: { 'messaging.system': 'kafka', 'messaging.destination': 'orders.created' },
      events: [],
      links: [],
      repairs: [],
    },
    {
      traceId,
      spanId: sKafkaSub,
      parentId: sKafkaPub,
      service: 'fulfillment-worker',
      name: 'CONSUME orders.created',
      kind: 'consumer',
      startNs: BASE_TIME + 245n * MS,
      endNs: BASE_TIME + 320n * MS,
      status: 'ok',
      attributes: { 'messaging.system': 'kafka', 'worker.concurrency': 4 },
      events: [],
      links: [],
      code: { file: 'workers/fulfillment.py', function: 'on_order_created', line: 34 },
      repairs: [],
    },
  ];

  return {
    traceId,
    spans,
    rootSpanId: sGateway,
    startNs: BASE_TIME,
    endNs: BASE_TIME + 320n * MS,
  };
}
