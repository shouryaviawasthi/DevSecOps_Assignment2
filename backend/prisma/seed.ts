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

  const alice = await prisma.user.upsert({
    where: { email: 'alice@example.com' },
    update: { name: 'Alice Sharma', role: Role.customer },
    create: {
      id: '11111111-1111-4111-8111-111111111111',
      name: 'Alice Sharma',
      email: 'alice@example.com',
      passwordHash: customerPass,
      role: Role.customer,
    },
  });

  const bob = await prisma.user.upsert({
    where: { email: 'bob@example.com' },
    update: { name: 'Bob Verma', role: Role.customer },
    create: {
      id: '22222222-2222-4222-8222-222222222222',
      name: 'Bob Verma',
      email: 'bob@example.com',
      passwordHash: customerPass,
      role: Role.customer,
    },
  });

  await prisma.user.upsert({
    where: { email: 'agent@shopcare.com' },
    update: { name: 'Priya Support', role: Role.support_agent },
    create: {
      id: '33333333-3333-4333-8333-333333333333',
      name: 'Priya Support',
      email: 'agent@shopcare.com',
      passwordHash: agentPass,
      role: Role.support_agent,
    },
  });

  await prisma.user.upsert({
    where: { email: 'admin@shopcare.com' },
    update: { name: 'Admin Lead', role: Role.admin },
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
      customerId: alice.id,
      status: OrderStatus.delivered,
      deliveryDate: daysAgo(3),
      totalAmount: 2499.0,
      itemName: 'Wireless Noise-Cancelling Headphones',
      category: 'electronics',
    },
    {
      id: 'ORD-1002',
      customerId: alice.id,
      status: OrderStatus.delivered,
      deliveryDate: daysAgo(2),
      totalAmount: 18500.0,
      itemName: '27-inch 4K IPS Monitor',
      category: 'electronics',
    },
    {
      id: 'ORD-1003',
      customerId: alice.id,
      status: OrderStatus.delivered,
      deliveryDate: daysAgo(45),
      totalAmount: 3200.0,
      itemName: 'Insulated Winter Jacket',
      category: 'apparel',
    },
    {
      id: 'ORD-1004',
      customerId: alice.id,
      status: OrderStatus.shipped,
      deliveryDate: null,
      totalAmount: 850.0,
      itemName: 'Handcrafted Ceramic Mug Set',
      category: 'home_kitchen',
    },
    {
      id: 'ORD-2001',
      customerId: bob.id,
      status: OrderStatus.delivered,
      deliveryDate: daysAgo(2),
      totalAmount: 4500.0,
      itemName: 'Mechanical Gaming Keyboard',
      category: 'electronics',
    },
  ];

  for (const order of ordersData) {
    await prisma.order.upsert({
      where: { id: order.id },
      update: {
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
      customerId: alice.id,
      orderId: 'ORD-1001',
      subject: 'Headphones left earcup crackling',
      description: 'My headphones arrived 3 days ago and the left earcup has static noise.',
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
          content: 'Hi, my Wireless Headphones (ORD-1001) have static noise in the left earcup.',
        },
        {
          ticketId: sampleTicket.id,
          senderType: SenderType.ai_agent,
          content:
            'I am sorry to hear about the issue with your headphones on order ORD-1001. Let me know if you would like me to check your return eligibility and process a refund.',
        },
      ],
    });
  }

  console.log('Seed completed: users, orders, and sample ticket ready.');
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
