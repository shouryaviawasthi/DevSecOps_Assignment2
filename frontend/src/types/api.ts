export type Role = 'customer' | 'support_agent' | 'admin';
export type OrderStatus = 'pending' | 'shipped' | 'delivered' | 'cancelled';
export type TicketStatus = 'open' | 'in_progress' | 'escalated' | 'resolved' | 'closed';
export type TicketPriority = 'low' | 'medium' | 'high' | 'urgent';
export type SenderType = 'customer' | 'ai_agent' | 'support_staff' | 'system';
export type RefundStatus = 'pending_review' | 'approved' | 'rejected' | 'processed';
export type EscalationDecision = 'pending' | 'approved' | 'rejected' | 'more_info_requested';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  createdAt?: string;
}

export interface Refund {
  id: string;
  orderId: string;
  ticketId: string;
  amount: string | number;
  reason: string;
  status: RefundStatus;
  createdAt: string;
  updatedAt?: string;
  order?: {
    id: string;
    itemName: string;
    category: string;
    totalAmount: string | number;
  };
  ticket?: {
    id: string;
    subject: string;
    status: TicketStatus;
  };
}

export interface Order {
  id: string;
  customerId: string;
  status: OrderStatus;
  deliveryDate: string | null;
  totalAmount: string | number;
  itemName: string;
  category: string;
  createdAt: string;
  refunds?: Refund[];
}

export interface Message {
  id: string;
  ticketId: string;
  senderType: SenderType;
  content: string;
  createdAt: string;
}

export interface Escalation {
  id: string;
  ticketId: string;
  summary: string;
  priority: TicketPriority;
  assignedTo: string | null;
  decision: EscalationDecision;
  internalNote: string | null;
  createdAt: string;
  updatedAt: string;
  ticket?: Ticket;
  assignee?: { id: string; name: string; email: string } | null;
}

export interface Ticket {
  id: string;
  customerId: string;
  orderId: string | null;
  subject: string;
  description: string;
  category: string;
  status: TicketStatus;
  priority: TicketPriority;
  createdAt: string;
  updatedAt: string;
  customer?: { id: string; name: string; email: string };
  order?: Order | null;
  messages?: Message[];
  refunds?: Refund[];
  escalations?: Escalation[];
}
