import { PrismaClient, Role, OrderStatus, TicketStatus, TicketPriority, SenderType } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

function daysAgo(days: number): Date {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d;
}

async function main() {
  const customerPass = await bcrypt.hash('Customer@123', 10);
  const agentPass = await bcrypt.hash('Agent@123', 10);
  const adminPass = await bcrypt.hash('Admin@123', 10);

  const shouryavi = await prisma.user.upsert({
    where: { id: '11111111-1111-4111-8111-111111111111' },
    update: { name: 'Shouryavi Awasthi', email: 'shouryavi@example.com', role: Role.customer },
    create: {
      id: '11111111-1111-4111-8111-111111111111',
      name: 'Shouryavi Awasthi',
      email: 'shouryavi@example.com',
      passwordHash: customerPass,
      role: Role.customer,
    },
  });

  const rishabh = await prisma.user.upsert({
    where: { id: '22222222-2222-4222-8222-222222222222' },
    update: { name: 'Rishabh Raj', email: 'rishabh@example.com', role: Role.customer },
    create: {
      id: '22222222-2222-4222-8222-222222222222',
      name: 'Rishabh Raj',
      email: 'rishabh@example.com',
      passwordHash: customerPass,
      role: Role.customer,
    },
  });

  const ayushi = await prisma.user.upsert({
    where: { id: '55555555-5555-4555-8555-555555555555' },
    update: { name: 'Ayushi Choyal', email: 'ayushi@example.com', role: Role.customer },
    create: {
      id: '55555555-5555-4555-8555-555555555555',
      name: 'Ayushi Choyal',
      email: 'ayushi@example.com',
      passwordHash: customerPass,
      role: Role.customer,
    },
  });

  await prisma.user.upsert({
    where: { id: '33333333-3333-4333-8333-333333333333' },
    update: { name: 'Rishabh', email: 'agent@shopcare.com', role: Role.support_agent },
    create: {
      id: '33333333-3333-4333-8333-333333333333',
      name: 'Rishabh',
      email: 'agent@shopcare.com',
      passwordHash: agentPass,
      role: Role.support_agent,
    },
  });

  await prisma.user.upsert({
    where: { id: '44444444-4444-4444-8444-444444444444' },
    update: { name: 'Admin Lead', email: 'admin@shopcare.com', role: Role.admin },
    create: {
      id: '44444444-4444-4444-8444-444444444444',
      name: 'Admin Lead',
      email: 'admin@shopcare.com',
      passwordHash: adminPass,
      role: Role.admin,
    },
  });

  const ordersData = [
    {
      id: 'ORD-1001',
      customerId: shouryavi.id,
      status: OrderStatus.delivered,
      deliveryDate: daysAgo(3),
      totalAmount: 2499.0,
      itemName: 'Wireless headphones',
      category: 'electronics',
    },
    {
      id: 'ORD-1002',
      customerId: shouryavi.id,
      status: OrderStatus.delivered,
      deliveryDate: daysAgo(2),
      totalAmount: 18500.0,
      itemName: 'Monitor',
      category: 'electronics',
    },
    {
      id: 'ORD-1003',
      customerId: rishabh.id,
      status: OrderStatus.delivered,
      deliveryDate: daysAgo(2),
      totalAmount: 399.0,
      itemName: 'Mama Earth Face Wash',
      category: 'personal_care',
    },
    {
      id: 'ORD-1004',
      customerId: ayushi.id,
      status: OrderStatus.delivered,
      deliveryDate: daysAgo(45),
      totalAmount: 3200.0,
      itemName: 'Blue Dress',
      category: 'apparel',
    },
  ];

  for (const order of ordersData) {
    await prisma.order.upsert({
      where: { id: order.id },
      update: {
        customerId: order.customerId,
        status: order.status,
        deliveryDate: order.deliveryDate,
        totalAmount: order.totalAmount,
        itemName: order.itemName,
        category: order.category,
      },
      create: order,
    });
  }

  const sampleTicket = await prisma.ticket.upsert({
    where: { id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa' },
    update: {},
    create: {
      id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      customerId: shouryavi.id,
      orderId: 'ORD-1001',
      subject: 'Wireless headphones left earcup crackling',
      description: 'My Wireless headphones arrived 3 days ago and the left earcup has static noise.',
      category: 'refund',
      status: TicketStatus.open,
      priority: TicketPriority.medium,
    },
  });

  const existingMessages = await prisma.message.count({
    where: { ticketId: sampleTicket.id },
  });

  if (existingMessages === 0) {
    await prisma.message.createMany({
      data: [
        {
          ticketId: sampleTicket.id,
          senderType: SenderType.customer,
          content: 'Hi, my Wireless headphones (ORD-1001) have static noise in the left earcup.',
        },
        {
          ticketId: sampleTicket.id,
          senderType: SenderType.ai_agent,
          content:
            'I am sorry to hear about the issue with your Wireless headphones on order ORD-1001. Let me know if you would like me to check your return eligibility and process a refund.',
        },
      ],
    });
  }

  console.log('Seed completed: Shouryavi Awasthi, Rishabh Raj, Ayushi Choyal, staff, and orders ready.');
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
