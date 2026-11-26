export const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'ShopCare AI — E-Commerce Customer Support & Refund API',
    version: '1.0.0',
    description:
      'REST API for customer authentication, order inspection, support tickets, AI chat, refunds, and human escalations.',
  },
  servers: [{ url: '/api', description: 'API Base Path' }],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
  },
  security: [{ bearerAuth: [] }],
  paths: {
    '/health': {
      get: {
        tags: ['System'],
        summary: 'Health check',
        security: [],
        responses: { '200': { description: 'Service healthy' }, '503': { description: 'Database degraded' } },
      },
    },
    '/auth/register': {
      post: {
        tags: ['Auth'],
        summary: 'Register a customer account',
        security: [],
        responses: { '201': { description: 'User created' }, '409': { description: 'Email already exists' } },
      },
    },
    '/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Authenticate and obtain JWT',
        security: [],
        responses: { '200': { description: 'Authenticated' }, '401': { description: 'Invalid credentials' } },
      },
    },
    '/auth/logout': {
      post: {
        tags: ['Auth'],
        summary: 'Logout current session',
        responses: { '200': { description: 'Logged out' } },
      },
    },
    '/auth/me': {
      get: {
        tags: ['Auth'],
        summary: 'Get authenticated user profile',
        responses: { '200': { description: 'User profile' }, '401': { description: 'Unauthorized' } },
      },
    },
    '/orders': {
      get: {
        tags: ['Orders'],
        summary: 'List orders (customers see own orders; staff see all)',
        responses: { '200': { description: 'Orders list' } },
      },
    },
    '/orders/{id}': {
      get: {
        tags: ['Orders'],
        summary: 'Get order details (ownership enforced)',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { '200': { description: 'Order detail' }, '404': { description: 'Order not found' } },
      },
    },
    '/tickets': {
      get: {
        tags: ['Tickets'],
        summary: 'List tickets with optional status, priority, and search query filters',
        responses: { '200': { description: 'Tickets list' } },
      },
      post: {
        tags: ['Tickets'],
        summary: 'Create a new support ticket',
        responses: { '201': { description: 'Ticket created' } },
      },
    },
    '/tickets/{id}': {
      get: {
        tags: ['Tickets'],
        summary: 'Get ticket details, order context, messages, refunds, and escalations',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { '200': { description: 'Ticket detail' }, '404': { description: 'Ticket not found' } },
      },
      patch: {
        tags: ['Tickets'],
        summary: 'Update ticket status or priority (Support Agent / Admin only)',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { '200': { description: 'Ticket updated' }, '403': { description: 'Forbidden' } },
      },
    },
    '/tickets/{id}/messages': {
      get: {
        tags: ['Messages'],
        summary: 'List conversation messages for a ticket',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { '200': { description: 'Messages list' } },
      },
      post: {
        tags: ['Messages'],
        summary: 'Send a message in a ticket conversation',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { '201': { description: 'Message created' } },
      },
    },
    '/refunds': {
      get: {
        tags: ['Refunds'],
        summary: 'List refunds (customers see own; staff see all)',
        responses: { '200': { description: 'Refunds list' } },
      },
      post: {
        tags: ['Refunds'],
        summary: 'Request a refund (enforces ownership, return window, idempotency, and ₹5,000 escalation)',
        responses: {
          '201': { description: 'Refund processed or escalated' },
          '200': { description: 'Duplicate idempotency key returned existing refund' },
          '422': { description: 'Rejected by return policy' },
        },
      },
    },
    '/refunds/{id}/decision': {
      post: {
        tags: ['Refunds'],
        summary: 'Approve or reject a pending refund (Support Agent / Admin only)',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { '200': { description: 'Refund decision recorded' }, '403': { description: 'Forbidden' } },
      },
    },
    '/escalations': {
      get: {
        tags: ['Escalations'],
        summary: 'List escalated cases (Support Agent / Admin only)',
        responses: { '200': { description: 'Escalations list' }, '403': { description: 'Forbidden' } },
      },
    },
    '/escalations/{id}/review': {
      post: {
        tags: ['Escalations'],
        summary: 'Review an escalation (approve, reject, or request more info)',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { '200': { description: 'Escalation reviewed' }, '403': { description: 'Forbidden' } },
      },
    },
  },
};
