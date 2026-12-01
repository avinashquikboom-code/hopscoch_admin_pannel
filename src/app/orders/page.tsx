'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { API_BASE } from '@/lib/api';
import { SELLER_CONFIG, normalizeSellerName } from '@/constants/seller';
import { useCurrency } from '@/context/currency-context';
import { AdminLayout } from '@/components/layout/admin-layout';
import { PageHeader, StatCard, ActionButton } from '@/components/ui/design-system';
import { Button } from '@/components/ui/button';
import { toast } from '@/components/ui/toast';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  useReactTable,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  ColumnDef,
  SortingState,
} from '@tanstack/react-table';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Sheet, SheetContent } from '@/components/ui/sheet';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  MoreVertical,
  Eye,
  Download,
  Filter,
  Truck,
  Package,
  CheckCircle,
  XCircle,
  Clock,
  RefreshCw,
  Calendar,
  DollarSign,
  CreditCard,
  Printer,
  MapPin,
  User,
  Mail,
  AlertCircle,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Edit,
  Loader2,
  ExternalLink,
  Copy,
  Building2,
  Receipt,
  X,
} from '@/components/icons/fa-icons';

// ── Types ────────────────────────────────────────────────────────────────────

interface RawOrderItem {
  product?: { title?: string; name?: string; price?: number };
  productName?: string;
  quantity?: number;
  price?: number;
  unitPrice?: number;
  selectedSize?: string;
  selectedColor?: string;
  variant?: { size?: string; color?: string };
  size?: string;
  color?: string;
}

interface RawAddress {
  recipientName?: string;
  fullName?: string;
  name?: string;
  addressLine1?: string;
  line1?: string;
  city?: string;
  state?: string;
  pincode?: string;
  postalCode?: string;
  phone?: string;
  phoneNumber?: string;
}

interface RawOrder {
  id?: string | number;
  orderNumber?: string;
  createdAt?: string;
  orderDate?: string;
  status?: string;
  paymentStatus?: string;
  payment?: { status?: string };
  totalAmount?: number;
  total?: number;
  subtotal?: number;
  subTotal?: number;
  shippingAmount?: number;
  shippingFee?: number;
  taxAmount?: number;
  customerName?: string;
  email?: string;
  phone?: string;
  user?: {
    firstName?: string;
    lastName?: string;
    name?: string;
    email?: string;
    phone?: string;
  };
  shippingAddress?: RawAddress | string;
  address?: RawAddress | string;
  items?: RawOrderItem[];
  orderItems?: RawOrderItem[];
  _count?: { items?: number };
  itemCount?: number;
  awbNumber?: string;
  trackingNumber?: string;
  courierName?: string;
  trackingUrl?: string;
  shipment?: {
    awb?: string;
    courier?: string;
    trackingUrl?: string;
    timeline?: { trackingUrl?: string };
  };
  shipments?: Array<{ trackingNumber?: string }>;
  sellerNameSnapshot?: string;
  sellerAddressSnapshot?: string;
  sellerContactSnapshot?: string;
  sellerGstNumber?: string;
  sellerName?: string;
  seller?: string | { name?: string };
  storeName?: string;
  sellerContact?: string;
  sellerAddress?: string;
  sellerEmail?: string;
}

interface NormalizedOrder {
  id: string;
  _rawId: string;
  customer: string;
  email: string;
  phone: string;
  amount: number;
  total: number;
  totalAmount: number;
  subtotal: number;
  shippingFee: number;
  taxAmount: number;
  sellerNameSnapshot?: string;
  sellerAddressSnapshot?: string;
  sellerContactSnapshot?: string;
  sellerGstNumber?: string;
  sellerName?: string;
  seller?: string | { name?: string };
  storeName?: string;
  sellerContact?: string;
  sellerAddress?: string;
  sellerEmail?: string;
  rawOrder?: RawOrder;
  status: string;
  paymentStatus: string;
  items: number;
  date: string;
  rawCreatedAt: string;
  trackingNumber: string;
  awbNumber: string;
  courierName: string;
  trackingUrl: string;
  address: string;
  orderItems: RawOrderItem[];
}

interface NormalizedOrderItem {
  name: string;
  quantity: number;
  price: number;
  size: string;
  color: string;
}

// ── API helper ──────────────────────────────────────────────────────────────

function authHeaders(): HeadersInit {
  const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null;
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

function getErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}

function normalizeOrder(raw: RawOrder | null | undefined): NormalizedOrder {
  if (!raw || typeof raw !== 'object') {
    return {
      id: '',
      _rawId: '',
      customer: 'Customer',
      email: '',
      phone: '',
      amount: 0,
      total: 0,
      totalAmount: 0,
      subtotal: 0,
      shippingFee: 0,
      taxAmount: 0,
      status: 'pending',
      paymentStatus: 'pending',
      items: 0,
      date: '',
      rawCreatedAt: '',
      trackingNumber: '',
      awbNumber: '',
      courierName: '',
      trackingUrl: '',
      address: 'Standard Shipping Address',
      orderItems: [],
    };
  }

  const user = raw.user || {};
  const rawAddr = raw.shippingAddress || raw.address || {};
  const shippingAddress: RawAddress = typeof rawAddr === 'object' ? rawAddr : {};
  const addressStr =
    typeof rawAddr === 'string'
      ? rawAddr
      : [
          shippingAddress.recipientName || shippingAddress.fullName || shippingAddress.name,
          shippingAddress.addressLine1 || shippingAddress.line1,
          shippingAddress.city,
          shippingAddress.state,
          shippingAddress.pincode || shippingAddress.postalCode,
        ]
          .filter(Boolean)
          .join(', ');

  const rawItems = raw.items || raw.orderItems || [];
  const totalAmount = Number(raw.totalAmount || raw.total || 0) || 0;

  let formattedDate = String(raw.orderDate || '');
  if (raw.createdAt) {
    try {
      const d = new Date(raw.createdAt);
      if (!isNaN(d.getTime())) {
        formattedDate =
          d.toLocaleString('en-IN', {
            timeZone: 'Asia/Kolkata',
            day: '2-digit',
            month: 'short',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            hour12: true,
          }) + ' IST';
      } else {
        formattedDate = String(raw.createdAt);
      }
    } catch {
      formattedDate = String(raw.createdAt);
    }
  }

  return {
    id: String(raw.orderNumber || raw.id || ''),
    _rawId: String(raw.id || raw.orderNumber || ''),
    customer: String(
      shippingAddress.fullName ||
        shippingAddress.recipientName ||
        shippingAddress.name ||
        `${user.firstName || ''} ${user.lastName || ''}`.trim() ||
        user.name ||
        (user.email ? user.email.split('@')[0] : '') ||
        raw.customerName ||
        'Customer'
    ),
    email: String(user.email || raw.email || ''),
    phone: String(shippingAddress.phone || shippingAddress.phoneNumber || user.phone || raw.phone || ''),
    amount: totalAmount,
    total: totalAmount,
    totalAmount,
    subtotal: Number(raw.subtotal || raw.subTotal || 0) || 0,
    shippingFee: Number(raw.shippingAmount || raw.shippingFee || 0) || 0,
    taxAmount: Number(raw.taxAmount || 0) || 0,
    sellerNameSnapshot: raw.sellerNameSnapshot,
    sellerAddressSnapshot: raw.sellerAddressSnapshot,
    sellerContactSnapshot: raw.sellerContactSnapshot,
    sellerGstNumber: raw.sellerGstNumber,
    sellerName: raw.sellerName,
    seller: raw.seller,
    storeName: raw.storeName,
    sellerContact: raw.sellerContact,
    sellerAddress: raw.sellerAddress,
    sellerEmail: raw.sellerEmail,
    rawOrder: raw,
    status: String(raw.status || 'pending').toLowerCase().trim(),
    paymentStatus: String(raw.paymentStatus || raw.payment?.status || 'pending').toLowerCase().trim(),
    items:
      Number(
        raw._count?.items ?? (Array.isArray(rawItems) ? rawItems.length : 0) ?? raw.itemCount ?? 0
      ) || 0,
    date: formattedDate,
    rawCreatedAt: String(raw.createdAt || raw.orderDate || ''),
    trackingNumber: String(
      raw.awbNumber ||
        raw.shipment?.awb ||
        raw.trackingNumber ||
        raw.shipments?.[0]?.trackingNumber ||
        ''
    ),
    awbNumber: String(raw.awbNumber || raw.shipment?.awb || raw.trackingNumber || ''),
    courierName: String(raw.courierName || raw.shipment?.courier || ''),
    trackingUrl: String(
      raw.trackingUrl || raw.shipment?.trackingUrl || raw.shipment?.timeline?.trackingUrl || ''
    ),
    address: addressStr || 'Standard Shipping Address',
    orderItems: Array.isArray(rawItems) ? rawItems : [],
  };
}

// ── Status styling (Light theme) ────────────────────────────────────────────

interface StatusMeta {
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  color: string;
}

const statusConfig: Record<string, StatusMeta> = {
  pending: {
    label: 'Pending',
    icon: Clock,
    color: 'bg-amber-50 text-amber-700 border-amber-200',
  },
  processing: {
    label: 'Processing',
    icon: Package,
    color: 'bg-blue-50 text-blue-700 border-blue-200',
  },
  confirmed: {
    label: 'Confirmed',
    icon: Package,
    color: 'bg-blue-50 text-blue-700 border-blue-200',
  },
  placed: {
    label: 'Placed',
    icon: Clock,
    color: 'bg-amber-50 text-amber-700 border-amber-200',
  },
  shipped: {
    label: 'Shipped',
    icon: Truck,
    color: 'bg-cyan-50 text-cyan-700 border-cyan-200',
  },
  dispatched: {
    label: 'Dispatched',
    icon: Truck,
    color: 'bg-cyan-50 text-cyan-700 border-cyan-200',
  },
  out_for_delivery: {
    label: 'Out for Delivery',
    icon: Truck,
    color: 'bg-sky-50 text-sky-700 border-sky-200',
  },
  delivered: {
    label: 'Delivered',
    icon: CheckCircle,
    color: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  completed: {
    label: 'Completed',
    icon: CheckCircle,
    color: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  cancelled: {
    label: 'Cancelled',
    icon: XCircle,
    color: 'bg-rose-50 text-rose-700 border-rose-200',
  },
  failed: {
    label: 'Failed',
    icon: XCircle,
    color: 'bg-rose-50 text-rose-700 border-rose-200',
  },
  returned: {
    label: 'Returned',
    icon: RefreshCw,
    color: 'bg-slate-100 text-slate-700 border-slate-200',
  },
  refunded: {
    label: 'Refunded',
    icon: RefreshCw,
    color: 'bg-slate-100 text-slate-700 border-slate-200',
  },
  on_hold: {
    label: 'On Hold',
    icon: AlertCircle,
    color: 'bg-orange-50 text-orange-700 border-orange-200',
  },
};

function getStatusInfo(status?: string): StatusMeta {
  const key = (status || 'pending').toLowerCase().trim();
  return (
    statusConfig[key] || {
      label: (status || 'Pending').replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase()),
      icon: Clock,
      color: 'bg-slate-100 text-slate-700 border-slate-200',
    }
  );
}

function getOrderItems(order: NormalizedOrder): NormalizedOrderItem[] {
  if (!order.orderItems || order.orderItems.length === 0) {
    return [{ name: 'Order Item', quantity: 1, price: order.amount, size: '—', color: '—' }];
  }
  return order.orderItems.map((item) => ({
    name: item.product?.title || item.product?.name || item.productName || 'Product',
    quantity: item.quantity || 1,
    price: Number(item.price || item.unitPrice || item.product?.price || 0),
    size: item.selectedSize || item.variant?.size || item.size || '—',
    color: item.selectedColor || item.variant?.color || item.color || '—',
  }));
}

function numberToWords(num: number): string {
  if (!num || isNaN(num)) return 'Zero';
  const a = [
    '',
    'One ',
    'Two ',
    'Three ',
    'Four ',
    'Five ',
    'Six ',
    'Seven ',
    'Eight ',
    'Nine ',
    'Ten ',
    'Eleven ',
    'Twelve ',
    'Thirteen ',
    'Fourteen ',
    'Fifteen ',
    'Sixteen ',
    'Seventeen ',
    'Eighteen ',
    'Nineteen ',
  ];
  const b = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  const inWords = (n: number): string => {
    if (n < 20) return a[n];
    if (n < 100) return b[Math.floor(n / 10)] + (n % 10 ? ' ' + a[n % 10] : '');
    if (n < 1000) return a[Math.floor(n / 100)] + 'Hundred ' + (n % 100 ? inWords(n % 100) : '');
    if (n < 100000) return inWords(Math.floor(n / 1000)) + 'Thousand ' + (n % 1000 ? inWords(n % 1000) : '');
    if (n < 10000000) return inWords(Math.floor(n / 100000)) + 'Lakh ' + (n % 100000 ? inWords(n % 100000) : '');
    return inWords(Math.floor(n / 10000000)) + 'Crore ' + (n % 10000000 ? inWords(n % 10000000) : '');
  };

  const whole = Math.floor(num);
  const decimal = Math.round((num - whole) * 100);
  let str = inWords(whole).trim() + ' Only';
  if (decimal > 0) {
    str = inWords(whole).trim() + ' and ' + inWords(decimal).trim() + ' Paise Only';
  }
  return str;
}

function generateFciSellerInvoiceHtml(order: NormalizedOrder, currencySymbol = '₹'): string {
  const items = getOrderItems(order);
  const totalAmt = Number(order.total || order.totalAmount || order.amount || 0);
  const dateStr = order.date || new Date().toLocaleDateString('en-IN');
  const invoiceNo = `INV-${(order.id || '').replace(/[^a-zA-Z0-9]/g, '')}`;
  const rawSeller =
    (typeof order.sellerNameSnapshot === 'string' ? order.sellerNameSnapshot : null) ||
    (typeof order.sellerName === 'string' ? order.sellerName : null) ||
    (typeof order.seller === 'string' ? order.seller : order.seller?.name) ||
    (typeof order.storeName === 'string' ? order.storeName : null);
  const sellerName = normalizeSellerName(rawSeller);
  const sellerContact = order.sellerContactSnapshot || order.sellerContact || SELLER_CONFIG.contactNumber;
  const sellerAddress = order.sellerAddressSnapshot || order.sellerAddress || SELLER_CONFIG.fullAddress;
  const sellerGst = order.sellerGstNumber || SELLER_CONFIG.gstin;
  const sellerEmail = order.sellerEmail || SELLER_CONFIG.supportEmail;

  const taxableTotal = totalAmt / 1.18;
  const totalGst = totalAmt - taxableTotal;
  const cgst = totalGst / 2;
  const sgst = totalGst / 2;

  const itemsRowsHtml = items
    .map((item, idx) => {
      const qty = Number(item.quantity || 1);
      const itemTotal = Number(item.price || 0) * qty;
      const itemTaxable = itemTotal / 1.18;
      const itemCgst = (itemTotal - itemTaxable) / 2;
      const itemSgst = itemCgst;

      return `
      <tr>
        <td style="padding: 10px; border: 1px solid #cbd5e1; text-align: center; font-size: 12px; color: #475569;">${idx + 1}</td>
        <td style="padding: 10px; border: 1px solid #cbd5e1; font-size: 12px; font-weight: 600; color: #0f172a;">
          ${item.name}
          ${item.size && item.size !== '—' ? `<br/><span style="font-size:11px; color:#64748b; font-weight: normal;">Size: ${item.size}</span>` : ''}
          ${item.color && item.color !== '—' ? `<span style="font-size:11px; color:#64748b; font-weight: normal;"> | Color: ${item.color}</span>` : ''}
        </td>
        <td style="padding: 10px; border: 1px solid #cbd5e1; text-align: center; font-size: 12px; color: #475569;">${qty}</td>
        <td style="padding: 10px; border: 1px solid #cbd5e1; text-align: right; font-size: 12px; color: #475569;">${currencySymbol}${itemTaxable.toFixed(2)}</td>
        <td style="padding: 10px; border: 1px solid #cbd5e1; text-align: right; font-size: 12px; color: #475569;">9% (${currencySymbol}${itemCgst.toFixed(2)})</td>
        <td style="padding: 10px; border: 1px solid #cbd5e1; text-align: right; font-size: 12px; color: #475569;">9% (${currencySymbol}${itemSgst.toFixed(2)})</td>
        <td style="padding: 10px; border: 1px solid #cbd5e1; text-align: right; font-size: 12px; font-weight: 700; color: #0f172a;">${currencySymbol}${itemTotal.toFixed(2)}</td>
      </tr>
    `;
    })
    .join('');

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8"/>
  <title>Tax Invoice - ${sellerName} #${order.id}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background: #fff; color: #1e293b; margin: 0; padding: 24px; }
    .invoice-card { max-width: 850px; margin: 0 auto; border: 1px solid #cbd5e1; padding: 30px; border-radius: 8px; box-shadow: 0 4px 12px rgba(0,0,0,0.05); }
    .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #0f766e; padding-bottom: 16px; margin-bottom: 20px; }
    .logo { font-size: 26px; font-weight: 900; color: #0f766e; letter-spacing: -0.5px; text-transform: uppercase; }
    .invoice-title { font-size: 20px; font-weight: 800; text-align: right; text-transform: uppercase; color: #0f172a; }
    .sub-title { font-size: 11px; text-align: right; color: #64748b; font-weight: 600; text-transform: uppercase; margin-top: 4px; }
    .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 20px; }
    .box { border: 1px solid #e2e8f0; border-radius: 6px; padding: 12px 16px; background: #f8fafc; }
    .box-title { font-size: 11px; font-weight: 800; text-transform: uppercase; color: #0f766e; margin-bottom: 6px; border-bottom: 1px solid #e2e8f0; padding-bottom: 4px; }
    .box p { font-size: 12px; margin: 3px 0; color: #334155; line-height: 1.4; }
    .box p strong { color: #0f172a; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
    th { background: #0f172a; color: #fff; font-size: 11px; font-weight: 700; text-transform: uppercase; padding: 10px; border: 1px solid #0f172a; text-align: left; }
    th.text-center { text-align: center; }
    th.text-right { text-align: right; }
    .totals-table { width: 320px; margin-left: auto; border: none; }
    .totals-table td { padding: 6px 12px; font-size: 12px; border: none; }
    .totals-table tr.grand-total td { font-size: 14px; font-weight: 900; color: #0f172a; border-top: 2px solid #0f766e; border-bottom: 2px solid #0f766e; background: #f0fdfa; }
    .footer { margin-top: 30px; border-top: 1px dashed #cbd5e1; padding-top: 16px; display: flex; justify-content: space-between; align-items: flex-end; }
    .terms { font-size: 10px; color: #64748b; max-width: 450px; line-height: 1.5; }
    .signatory { text-align: right; font-size: 12px; font-weight: 700; color: #0f172a; }
    .signatory-space { height: 40px; margin: 8px 0; border-bottom: 1px dashed #cbd5e1; width: 160px; margin-left: auto; }
    @media print {
      body { padding: 0; background: #fff; }
      .invoice-card { border: none; box-shadow: none; padding: 0; width: 100%; }
      .no-print { display: none !important; }
    }
  </style>
</head>
<body>
  <div class="no-print" style="max-width: 850px; margin: 0 auto 16px auto; display: flex; justify-content: flex-end; gap: 10px;">
    <button onclick="window.print()" style="background: #0f766e; color: #fff; border: none; padding: 10px 20px; border-radius: 6px; font-weight: 700; font-size: 13px; cursor: pointer;">Print Invoice / Save as PDF</button>
  </div>
  <div class="invoice-card">
    <div class="header">
      <div>
        <div class="logo">${sellerName}</div>
        <div style="font-size: 11px; color: #334155; margin-top: 4px;"><strong>GSTIN:</strong> ${sellerGst}</div>
        <div style="font-size: 11px; color: #334155; margin-top: 2px;"><strong>Support:</strong> ${sellerEmail}</div>
        <div style="font-size: 11px; color: #334155; margin-top: 2px; max-width: 380px;"><strong>Address:</strong> ${sellerAddress}</div>
      </div>
      <div>
        <div class="invoice-title">Tax Invoice</div>
        <div class="sub-title">Original for Recipient</div>
      </div>
    </div>
    <div class="info-grid">
      <div class="box">
        <div class="box-title">Sold By (Seller Details)</div>
        <p><strong>${sellerName}</strong></p>
        <p>${sellerAddress}</p>
        <p><strong>GSTIN:</strong> ${sellerGst}</p>
        <p><strong>Support:</strong> ${sellerEmail}</p>
        <p><strong>Contact:</strong> ${sellerContact}</p>
      </div>
      <div class="box">
        <div class="box-title">Invoice & Order Summary</div>
        <p><strong>Invoice No:</strong> ${invoiceNo}</p>
        <p><strong>Invoice Date:</strong> ${new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</p>
        <p><strong>Order ID:</strong> #${order.id}</p>
        <p><strong>Order Date:</strong> ${dateStr}</p>
        <p><strong>Place of Supply:</strong> Gujarat (24)</p>
      </div>
    </div>
    <div class="info-grid">
      <div class="box">
        <div class="box-title">Billing Address</div>
        <p><strong>${order.customer}</strong></p>
        <p>${order.address}</p>
        <p><strong>Phone:</strong> ${order.phone || 'N/A'}</p>
        <p><strong>Email:</strong> ${order.email || 'N/A'}</p>
      </div>
      <div class="box">
        <div class="box-title">Shipping & Delivery Details</div>
        <p><strong>${order.customer}</strong></p>
        <p>${order.address}</p>
        <p><strong>Logistics Carrier:</strong> ${order.courierName || 'Express Delivery'}</p>
        <p><strong>Tracking AWB:</strong> ${order.trackingNumber || 'Awaiting Dispatch'}</p>
      </div>
    </div>
    <table>
      <thead>
        <tr>
          <th class="text-center" style="width: 40px;">#</th>
          <th>Item Description & Specification</th>
          <th class="text-center" style="width: 50px;">Qty</th>
          <th class="text-right" style="width: 100px;">Taxable Val</th>
          <th class="text-right" style="width: 90px;">CGST</th>
          <th class="text-right" style="width: 90px;">SGST</th>
          <th class="text-right" style="width: 100px;">Total</th>
        </tr>
      </thead>
      <tbody>${itemsRowsHtml}</tbody>
    </table>
    <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 20px;">
      <div style="max-width: 480px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 12px 16px;">
        <p style="font-size: 11px; font-weight: 700; color: #0f766e; margin: 0 0 4px 0; text-transform: uppercase;">Amount in Words</p>
        <p style="font-size: 13px; font-weight: 800; color: #0f172a; margin: 0 0 10px 0;">${numberToWords(totalAmt)}</p>
        <p style="font-size: 11px; font-weight: 700; color: #0f766e; margin: 8px 0 4px 0; text-transform: uppercase;">Payment Mode & Status</p>
        <p style="font-size: 12px; color: #334155; margin: 0;">
          <strong>Mode:</strong> ${order.paymentStatus === 'paid' ? 'Prepaid (UPI / Card / NetBanking)' : 'Cash On Delivery (COD)'} &nbsp;|&nbsp;
          <strong>Status:</strong> <span style="color: ${order.paymentStatus === 'paid' ? '#059669' : '#d97706'}; font-weight: 800;">${(order.paymentStatus || 'pending').toUpperCase()}</span>
        </p>
      </div>
      <table class="totals-table">
        <tr><td style="color: #64748b;">Subtotal (Excl. Tax):</td><td style="text-align: right; font-weight: 600;">${currencySymbol}${taxableTotal.toFixed(2)}</td></tr>
        <tr><td style="color: #64748b;">CGST (9%):</td><td style="text-align: right; font-weight: 600;">${currencySymbol}${cgst.toFixed(2)}</td></tr>
        <tr><td style="color: #64748b;">SGST (9%):</td><td style="text-align: right; font-weight: 600;">${currencySymbol}${sgst.toFixed(2)}</td></tr>
        <tr><td style="color: #64748b;">Shipping Charges:</td><td style="text-align: right; font-weight: 600; color: #059669;">FREE</td></tr>
        <tr class="grand-total"><td>Grand Total:</td><td style="text-align: right;">${currencySymbol}${totalAmt.toFixed(2)}</td></tr>
      </table>
    </div>
    <div class="footer">
      <div class="terms">
        <p style="font-weight: 700; color: #0f172a; margin-bottom: 4px;">Terms & Conditions / Declaration:</p>
        <p style="margin: 2px 0;">1. Goods once sold are eligible for return as per ${sellerName} Return Policy.</p>
        <p style="margin: 2px 0;">2. All disputes are subject to Ahmedabad judicial jurisdiction.</p>
        <p style="margin: 2px 0;">3. This is a computer-generated tax invoice for ${sellerName} and requires no physical signature.</p>
      </div>
      <div class="signatory">
        <p style="margin: 0; color: #64748b; font-size: 11px;">For <strong>${sellerName}</strong></p>
        <div class="signatory-space"></div>
        <p style="margin: 0; font-size: 11px;">Authorized Signatory</p>
      </div>
    </div>
  </div>
</body>
</html>
  `;
}

function generateOrderReceiptHtml(order: NormalizedOrder, currencySymbol = '₹'): string {
  const items = getOrderItems(order);
  const totalAmt = Number(order.total || order.totalAmount || order.amount || 0);
  const dateStr = order.date || new Date().toLocaleDateString('en-IN');
  const receiptNo = `RCP-${(order.id || '').replace(/[^a-zA-Z0-9]/g, '')}`;
  const rawSeller =
    (typeof order.sellerNameSnapshot === 'string' ? order.sellerNameSnapshot : null) ||
    (typeof order.sellerName === 'string' ? order.sellerName : null) ||
    (typeof order.seller === 'string' ? order.seller : order.seller?.name) ||
    (typeof order.storeName === 'string' ? order.storeName : null);
  const sellerName = normalizeSellerName(rawSeller);
  const sellerContact = order.sellerContactSnapshot || order.sellerContact || SELLER_CONFIG.contactNumber;
  const sellerAddress = order.sellerAddressSnapshot || order.sellerAddress || SELLER_CONFIG.fullAddress;
  const sellerGst = order.sellerGstNumber || SELLER_CONFIG.gstin;
  const sellerEmail = order.sellerEmail || SELLER_CONFIG.supportEmail;

  const itemsRowsHtml = items
    .map((item, idx) => {
      const qty = Number(item.quantity || 1);
      const itemTotal = Number(item.price || 0) * qty;

      return `
      <tr>
        <td style="padding: 10px; border: 1px solid #cbd5e1; text-align: center; font-size: 12px; color: #475569;">${idx + 1}</td>
        <td style="padding: 10px; border: 1px solid #cbd5e1; font-size: 12px; font-weight: 600; color: #0f172a;">
          ${item.name}
          ${item.size && item.size !== '—' ? `<br/><span style="font-size:11px; color:#64748b; font-weight: normal;">Size: ${item.size}</span>` : ''}
          ${item.color && item.color !== '—' ? `<span style="font-size:11px; color:#64748b; font-weight: normal;"> | Color: ${item.color}</span>` : ''}
        </td>
        <td style="padding: 10px; border: 1px solid #cbd5e1; text-align: center; font-size: 12px; color: #475569;">${qty}</td>
        <td style="padding: 10px; border: 1px solid #cbd5e1; text-align: right; font-size: 12px; color: #475569;">${currencySymbol}${Number(item.price || 0).toFixed(2)}</td>
        <td style="padding: 10px; border: 1px solid #cbd5e1; text-align: right; font-size: 12px; font-weight: 700; color: #0f172a;">${currencySymbol}${itemTotal.toFixed(2)}</td>
      </tr>
    `;
    })
    .join('');

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8"/>
  <title>Payment Receipt - ${sellerName} #${order.id}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background: #fff; color: #1e293b; margin: 0; padding: 24px; }
    .receipt-card { max-width: 800px; margin: 0 auto; border: 1px solid #cbd5e1; padding: 30px; border-radius: 8px; box-shadow: 0 4px 12px rgba(0,0,0,0.05); }
    .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #0f766e; padding-bottom: 16px; margin-bottom: 20px; }
    .logo { font-size: 24px; font-weight: 900; color: #0f766e; letter-spacing: -0.5px; text-transform: uppercase; }
    .receipt-title { font-size: 20px; font-weight: 800; text-align: right; text-transform: uppercase; color: #0f172a; }
    .sub-title { font-size: 11px; text-align: right; color: #64748b; font-weight: 600; text-transform: uppercase; margin-top: 4px; }
    .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 20px; }
    .box { border: 1px solid #e2e8f0; border-radius: 6px; padding: 12px 16px; background: #f8fafc; }
    .box-title { font-size: 11px; font-weight: 800; text-transform: uppercase; color: #0f766e; margin-bottom: 6px; border-bottom: 1px solid #e2e8f0; padding-bottom: 4px; }
    .box p { font-size: 12px; margin: 3px 0; color: #334155; line-height: 1.4; }
    .box p strong { color: #0f172a; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
    th { background: #0f172a; color: #fff; font-size: 11px; font-weight: 700; text-transform: uppercase; padding: 10px; border: 1px solid #0f172a; text-align: left; }
    .totals-table { width: 300px; margin-left: auto; border: none; }
    .totals-table td { padding: 6px 12px; font-size: 12px; border: none; }
    .totals-table tr.grand-total td { font-size: 14px; font-weight: 900; color: #0f172a; border-top: 2px solid #0f766e; border-bottom: 2px solid #0f766e; background: #f0fdfa; }
    .footer { margin-top: 30px; border-top: 1px dashed #cbd5e1; padding-top: 16px; display: flex; justify-content: space-between; align-items: flex-end; }
    .terms { font-size: 10px; color: #64748b; max-width: 450px; line-height: 1.5; }
    @media print {
      body { padding: 0; background: #fff; }
      .receipt-card { border: none; box-shadow: none; padding: 0; width: 100%; }
      .no-print { display: none !important; }
    }
  </style>
</head>
<body>
  <div class="no-print" style="max-width: 800px; margin: 0 auto 16px auto; display: flex; justify-content: flex-end; gap: 10px;">
    <button onclick="window.print()" style="background: #0f766e; color: #fff; border: none; padding: 10px 20px; border-radius: 6px; font-weight: 700; font-size: 13px; cursor: pointer;">Print Receipt</button>
  </div>
  <div class="receipt-card">
    <div class="header">
      <div>
        <div class="logo">${sellerName}</div>
        <div style="font-size: 11px; color: #334155; margin-top: 4px;"><strong>GSTIN:</strong> ${sellerGst}</div>
        <div style="font-size: 11px; color: #334155; margin-top: 2px;"><strong>Email:</strong> ${sellerEmail}</div>
        <div style="font-size: 11px; color: #334155; margin-top: 2px; max-width: 380px;"><strong>Address:</strong> ${sellerAddress}</div>
        <div style="font-size: 11px; color: #334155; margin-top: 2px;"><strong>Phone:</strong> ${sellerContact}</div>
      </div>
      <div>
        <div class="receipt-title">Payment Receipt</div>
        <div class="sub-title">Official Acknowledgement</div>
        <div style="font-size: 11px; color: #0f766e; font-weight: bold; margin-top: 4px;">Status: ${(order.paymentStatus || 'PAID').toUpperCase()}</div>
      </div>
    </div>
    <div class="info-grid">
      <div class="box">
        <div class="box-title">Seller Details</div>
        <p><strong>${sellerName}</strong></p>
        <p>${sellerAddress}</p>
        <p><strong>GSTIN:</strong> ${sellerGst}</p>
        <p><strong>Support:</strong> ${sellerEmail}</p>
        <p><strong>Contact:</strong> ${sellerContact}</p>
      </div>
      <div class="box">
        <div class="box-title">Receipt & Order Summary</div>
        <p><strong>Receipt No:</strong> ${receiptNo}</p>
        <p><strong>Receipt Date:</strong> ${new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</p>
        <p><strong>Order ID:</strong> #${order.id}</p>
        <p><strong>Order Date:</strong> ${dateStr}</p>
        <p><strong>Customer:</strong> ${order.customer}</p>
      </div>
    </div>
    <table>
      <thead>
        <tr>
          <th style="width: 40px; text-align: center;">#</th>
          <th>Item Description</th>
          <th style="width: 50px; text-align: center;">Qty</th>
          <th style="width: 110px; text-align: right;">Unit Price</th>
          <th style="width: 110px; text-align: right;">Total</th>
        </tr>
      </thead>
      <tbody>${itemsRowsHtml}</tbody>
    </table>
    <table class="totals-table">
      <tr class="grand-total"><td>Total Amount Paid:</td><td style="text-align: right;">${currencySymbol}${totalAmt.toFixed(2)}</td></tr>
    </table>
    <div class="footer">
      <div class="terms">
        <p style="font-weight: 700; color: #0f172a; margin-bottom: 4px;">Receipt Information:</p>
        <p style="margin: 2px 0;">This payment receipt is issued by ${sellerName} as official acknowledgement of payment received.</p>
      </div>
      <div style="text-align: right; font-size: 11px; color: #64748b;">
        <p>Generated by ${sellerName} Billing</p>
      </div>
    </div>
  </div>
</body>
</html>
  `;
}

function getAvatarFallback(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'CU';
  return parts
    .map((p) => p[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

function getAvatarColor(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  const styles = [
    'bg-[#0F766E]/10 text-[#0F766E] border border-[#0F766E]/20',
    'bg-sky-50 text-sky-700 border border-sky-200',
    'bg-emerald-50 text-emerald-700 border border-emerald-200',
    'bg-amber-50 text-amber-700 border border-amber-200',
    'bg-slate-100 text-slate-700 border border-slate-200',
  ];
  return styles[Math.abs(hash) % styles.length];
}

function extractOrdersArray(json: unknown): RawOrder[] {
  if (!json || typeof json !== 'object') return [];
  const obj = json as { data?: unknown; orders?: unknown };
  const rawData =
    (obj.data && typeof obj.data === 'object' && 'orders' in obj.data
      ? (obj.data as { orders?: unknown }).orders
      : undefined) ??
    obj.orders ??
    obj.data ??
    json;
  if (Array.isArray(rawData)) return rawData as RawOrder[];
  if (rawData && typeof rawData === 'object' && Array.isArray((rawData as { orders?: unknown }).orders)) {
    return (rawData as { orders: RawOrder[] }).orders;
  }
  return [];
}

// ── Page Component ───────────────────────────────────────────────────────────

export default function OrdersPage() {
  const { fmt: fmtPrice, currencySymbol } = useCurrency();
  const [ordersList, setOrdersList] = useState<NormalizedOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('all');

  // Advanced filters
  const [showFilters, setShowFilters] = useState(false);
  const [paymentFilter, setPaymentFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('all');
  const [minAmount, setMinAmount] = useState('');
  const [maxAmount, setMaxAmount] = useState('');

  // Slide-out preview
  const [selectedOrder, setSelectedOrder] = useState<NormalizedOrder | null>(null);

  // Ship Order modal
  const [shipModalOpen, setShipModalOpen] = useState(false);
  const [shippingOrder, setShippingOrder] = useState<NormalizedOrder | null>(null);
  const [shipCourier, setShipCourier] = useState('Delhivery');
  const [shipCustomCourier, setShipCustomCourier] = useState('');
  const [shipAwb, setShipAwb] = useState('');
  const [shipTrackingUrl, setShipTrackingUrl] = useState('');
  const [submittingShip, setSubmittingShip] = useState(false);

  const [sorting, setSorting] = useState<SortingState>([]);

  // ── Invoice / Receipt handlers ────────────────────────────────────────────

  const handlePrintInvoice = (order: NormalizedOrder) => {
    if (!order) return;
    const html = generateFciSellerInvoiceHtml(order, currencySymbol);
    const printWin = window.open('', '_blank', 'width=900,height=900');
    if (printWin) {
      printWin.document.write(html);
      printWin.document.close();
      printWin.focus();
      setTimeout(() => {
        printWin.print();
      }, 300);
    } else {
      toast.error('Popup blocked! Please allow popups to print invoices.');
    }
  };

  const handleDownloadInvoice = (order: NormalizedOrder) => {
    if (!order) return;
    const html = generateFciSellerInvoiceHtml(order, currencySymbol);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Tax_Invoice_${(order.id || 'Order').replace(/[^a-zA-Z0-9]/g, '_')}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    handlePrintInvoice(order);
    toast.success(`Downloading Tax Invoice for Order #${order.id}`);
  };

  const handlePrintReceipt = (order: NormalizedOrder) => {
    if (!order) return;
    const html = generateOrderReceiptHtml(order, currencySymbol);
    const printWin = window.open('', '_blank', 'width=900,height=900');
    if (printWin) {
      printWin.document.write(html);
      printWin.document.close();
      printWin.focus();
      setTimeout(() => {
        printWin.print();
      }, 300);
    } else {
      toast.error('Popup blocked! Please allow popups to print receipts.');
    }
  };

  const handleDownloadReceipt = (order: NormalizedOrder) => {
    if (!order) return;
    const html = generateOrderReceiptHtml(order, currencySymbol);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Payment_Receipt_${(order.id || 'Order').replace(/[^a-zA-Z0-9]/g, '_')}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    handlePrintReceipt(order);
    toast.success(`Downloading Payment Receipt for Order #${order.id}`);
  };

  // ── Fetch orders ──────────────────────────────────────────────────────────

  const fetchOrders = useCallback(async (isBackground = false) => {
    if (isBackground) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/api/v1/admin/orders`, { headers: authHeaders() });
      const json: unknown = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg =
          json && typeof json === 'object' && 'message' in json
            ? String((json as { message?: unknown }).message)
            : `Failed to load orders (${res.status})`;
        throw new Error(msg);
      }
      setOrdersList(extractOrdersArray(json).map(normalizeOrder));
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'Could not fetch orders'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function loadInitial() {
      try {
        const res = await fetch(`${API_BASE}/api/v1/admin/orders`, { headers: authHeaders() });
        const json: unknown = await res.json().catch(() => ({}));
        if (!res.ok) {
          const msg =
            json && typeof json === 'object' && 'message' in json
              ? String((json as { message?: unknown }).message)
              : `Failed to load orders (${res.status})`;
          throw new Error(msg);
        }
        if (!cancelled) {
          setOrdersList(extractOrdersArray(json).map(normalizeOrder));
          setError(null);
        }
      } catch (err: unknown) {
        if (!cancelled) {
          setError(getErrorMessage(err, 'Could not fetch orders'));
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }
    void loadInitial();

    const interval = setInterval(() => {
      void fetchOrders(true);
    }, 30000);

    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [fetchOrders]);

  // ── Ship modal & status updates ───────────────────────────────────────────

  const openShipModalForOrder = (order: NormalizedOrder) => {
    if (!order) return;
    setShippingOrder(order);
    setShipAwb(order.awbNumber || order.trackingNumber || '');
    setShipTrackingUrl(order.trackingUrl || '');
    const standardCouriers = [
      'Delhivery',
      'Bluedart',
      'DTDC',
      'India Post',
      'Ecom Express',
      'Shiprocket',
      'XpressBees',
    ];
    if (order.courierName) {
      if (standardCouriers.includes(order.courierName)) {
        setShipCourier(order.courierName);
        setShipCustomCourier('');
      } else {
        setShipCourier('Other');
        setShipCustomCourier(order.courierName);
      }
    } else {
      setShipCourier('Delhivery');
      setShipCustomCourier('');
    }
    setShipModalOpen(true);
  };

  const handleShipSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shippingOrder || submittingShip) return;
    const cleanAwb = shipAwb.trim();
    if (!cleanAwb) {
      toast.error('AWB number is required.');
      return;
    }
    const finalCourier = shipCourier === 'Other' ? shipCustomCourier.trim() : shipCourier;
    if (!finalCourier) {
      toast.error('Shipping company is required.');
      return;
    }
    const cleanUrl = shipTrackingUrl.trim();
    if (cleanUrl && !/^https?:\/\//i.test(cleanUrl)) {
      toast.error('Tracking URL must start with http:// or https://');
      return;
    }

    setSubmittingShip(true);
    const rawId = shippingOrder._rawId || shippingOrder.id;

    try {
      const res = await fetch(`${API_BASE}/api/v1/admin/orders/${rawId}`, {
        method: 'PATCH',
        headers: authHeaders(),
        body: JSON.stringify({
          status: 'SHIPPED',
          courierName: finalCourier,
          shippingCompany: finalCourier,
          awbNumber: cleanAwb,
          ...(cleanUrl ? { trackingUrl: cleanUrl } : {}),
        }),
      });
      const data: unknown = await res.json().catch(() => ({}));
      if (res.ok) {
        toast.success(`Order #${shippingOrder.id} marked as SHIPPED with AWB: ${cleanAwb}`);
        setShipModalOpen(false);
        await fetchOrders(true);
        if (
          selectedOrder &&
          (selectedOrder.id === shippingOrder.id || selectedOrder._rawId === rawId)
        ) {
          const responseTrackingUrl =
            data &&
            typeof data === 'object' &&
            'data' in data &&
            typeof (data as { data?: { trackingUrl?: unknown } }).data?.trackingUrl === 'string'
              ? (data as { data: { trackingUrl: string } }).data.trackingUrl
              : '';
          setSelectedOrder((prev) =>
            prev
              ? {
                  ...prev,
                  status: 'shipped',
                  awbNumber: cleanAwb,
                  trackingNumber: cleanAwb,
                  courierName: finalCourier,
                  trackingUrl: responseTrackingUrl || cleanUrl,
                }
              : prev
          );
        }
      } else {
        const msg =
          data && typeof data === 'object' && 'message' in data
            ? String((data as { message?: unknown }).message)
            : 'Failed to update order tracking details';
        toast.error(msg);
      }
    } catch (err: unknown) {
      toast.error(`Error: ${getErrorMessage(err, 'Unable to update tracking')}`);
    } finally {
      setSubmittingShip(false);
    }
  };

  const handleUpdateStatus = async (orderId: string, newStatus: string) => {
    const order = ordersList.find((o) => o.id === orderId);
    if (newStatus === 'shipped') {
      if (order) openShipModalForOrder(order);
      return;
    }
    const rawId = order?._rawId || orderId;

    const patch = (o: NormalizedOrder): NormalizedOrder => {
      if (o.id !== orderId) return o;
      return {
        ...o,
        status: newStatus,
        paymentStatus: newStatus === 'refunded' ? 'refunded' : o.paymentStatus,
      };
    };
    setOrdersList((prev) => prev.map(patch));
    setSelectedOrder((prev) => (prev ? patch(prev) : prev));

    try {
      const STATUS_MAP: Record<string, string> = {
        pending: 'PENDING',
        confirmed: 'CONFIRMED',
        processing: 'PROCESSING',
        packed: 'PACKED',
        ready_to_ship: 'READY_TO_SHIP',
        shipped: 'SHIPPED',
        in_transit: 'IN_TRANSIT',
        out_for_delivery: 'OUT_FOR_DELIVERY',
        delivered: 'DELIVERED',
        cancelled: 'CANCELLED',
        return_requested: 'RETURN_REQUESTED',
        returned: 'RETURNED',
        refund_processing: 'REFUND_PROCESSING',
        refund_completed: 'REFUND_COMPLETED',
      };
      const dbStatus = STATUS_MAP[newStatus] || newStatus.toUpperCase();
      await fetch(`${API_BASE}/api/v1/admin/orders/${rawId}`, {
        method: 'PATCH',
        headers: authHeaders(),
        body: JSON.stringify({ status: dbStatus }),
      });
      toast.success(`Order #${orderId} updated to ${getStatusInfo(newStatus).label}`);
      await fetchOrders(true);
    } catch {
      toast.error('Failed to update order status');
      await fetchOrders(true);
    }
  };

  // ── Filtering & Table ─────────────────────────────────────────────────────

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return ordersList.filter((order) => {
      if (!order) return false;

      const matchesSearch =
        !q ||
        order.customer.toLowerCase().includes(q) ||
        order.id.toLowerCase().includes(q) ||
        order.email.toLowerCase().includes(q) ||
        order.trackingNumber.toLowerCase().includes(q);

      const orderStatus = order.status.toLowerCase();
      const matchesTab =
        activeTab === 'all' ||
        (activeTab === 'processing' &&
          ['processing', 'pending', 'confirmed', 'paid', 'placed', 'created', 'order_placed'].includes(
            orderStatus
          )) ||
        (activeTab === 'shipped' &&
          ['shipped', 'out_for_delivery', 'in_transit', 'packed', 'ready_to_ship'].includes(
            orderStatus
          )) ||
        (activeTab === 'delivered' && ['delivered', 'completed'].includes(orderStatus)) ||
        (activeTab === 'cancelled' &&
          ['cancelled', 'refunded', 'return_requested', 'returned'].includes(orderStatus)) ||
        orderStatus === activeTab;

      const matchesPayment =
        paymentFilter === 'all' || order.paymentStatus.toLowerCase() === paymentFilter;

      let matchesDate = true;
      const dateSource = order.rawCreatedAt || order.date;
      if (dateFilter !== 'all' && dateSource) {
        const orderDate = new Date(dateSource);
        if (!isNaN(orderDate.getTime())) {
          const today = new Date();
          const diffDays = Math.ceil(
            Math.abs(today.getTime() - orderDate.getTime()) / (1000 * 60 * 60 * 24)
          );
          if (dateFilter === 'today') matchesDate = diffDays <= 1;
          else if (dateFilter === '7days') matchesDate = diffDays <= 7;
          else if (dateFilter === '30days') matchesDate = diffDays <= 30;
        }
      }

      const matchesMinAmount = minAmount === '' || order.amount >= parseFloat(minAmount);
      const matchesMaxAmount = maxAmount === '' || order.amount <= parseFloat(maxAmount);

      return (
        matchesSearch &&
        matchesTab &&
        matchesPayment &&
        matchesDate &&
        matchesMinAmount &&
        matchesMaxAmount
      );
    });
  }, [ordersList, searchQuery, activeTab, paymentFilter, dateFilter, minAmount, maxAmount]);

  const orderColumns = useMemo<ColumnDef<NormalizedOrder>[]>(
    () => [
      { accessorKey: 'id', header: 'Order ID' },
      { accessorKey: 'customer', header: 'Customer' },
      { accessorKey: 'date', header: 'Date' },
      { accessorKey: 'items', header: 'Items' },
      { accessorKey: 'amount', header: 'Amount' },
      { accessorKey: 'paymentStatus', header: 'Payment' },
      { accessorKey: 'status', header: 'Status' },
      { accessorKey: 'trackingNumber', header: 'Tracking' },
    ],
    []
  );

  const ordersTable = useReactTable({
    data: filteredOrders,
    columns: orderColumns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize: 15 } },
  });

  const stats = useMemo(() => {
    const totalCount = ordersList.length;
    const totalRevenue = ordersList
      .filter((o) => o.status !== 'cancelled')
      .reduce((sum, o) => sum + o.amount, 0);
    const activeCount = ordersList.filter((o) =>
      ['pending', 'processing', 'confirmed', 'placed'].includes(o.status)
    ).length;
    const shippedCount = ordersList.filter((o) =>
      ['shipped', 'in_transit', 'out_for_delivery', 'dispatched'].includes(o.status)
    ).length;
    const deliveredCount = ordersList.filter((o) =>
      ['delivered', 'completed'].includes(o.status)
    ).length;

    return { totalCount, totalRevenue, activeCount, shippedCount, deliveredCount };
  }, [ordersList]);

  const getStatusCount = (status: string) => {
    if (status === 'all') return ordersList.length;
    return ordersList.filter((o) => {
      if (status === 'processing')
        return ['processing', 'pending', 'confirmed', 'paid', 'placed', 'created', 'order_placed'].includes(
          o.status
        );
      if (status === 'shipped')
        return ['shipped', 'out_for_delivery', 'in_transit', 'packed', 'ready_to_ship'].includes(
          o.status
        );
      if (status === 'delivered') return ['delivered', 'completed'].includes(o.status);
      if (status === 'cancelled')
        return ['cancelled', 'refunded', 'return_requested', 'returned'].includes(o.status);
      return o.status === status;
    }).length;
  };

  const isFiltersApplied =
    paymentFilter !== 'all' || dateFilter !== 'all' || minAmount !== '' || maxAmount !== '';

  const handleResetFilters = () => {
    setPaymentFilter('all');
    setDateFilter('all');
    setMinAmount('');
    setMaxAmount('');
  };

  const handleExportCsv = () => {
    if (filteredOrders.length === 0) {
      toast.error('No orders to export');
      return;
    }
    const headers = ['Order ID', 'Customer', 'Email', 'Date', 'Items', 'Amount', 'Payment', 'Status', 'AWB'];
    const escape = (val: string | number) => `"${String(val).replace(/"/g, '""')}"`;
    const rows = filteredOrders.map((o) =>
      [o.id, o.customer, o.email, o.date, o.items, o.amount.toFixed(2), o.paymentStatus, o.status, o.trackingNumber]
        .map(escape)
        .join(',')
    );
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `orders_export_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success(`Exported ${filteredOrders.length} orders to CSV`);
  };

  return (
    <AdminLayout>
      <div className="space-y-6 pb-12">
        {/* Page Header */}
        <PageHeader
          titlePart1="Order"
          titlePart2="Processing"
          badgeText="Orders Command Center"
          subtitle="Track transactions, process fulfillments, generate invoices, and manage dispatch AWB."
          icon={<Package className="h-5 w-5" />}
          actions={
            <>
              <ActionButton
                variant="outline"
                onClick={() => void fetchOrders(true)}
                disabled={refreshing || loading}
                icon={<RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />}
              >
                Refresh
              </ActionButton>
              <ActionButton
                variant="primary"
                onClick={handleExportCsv}
                icon={<Download className="h-4 w-4" />}
              >
                Export CSV
              </ActionButton>
            </>
          }
        />

        {/* 4-Card KPI Summary Strip */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            featured
            tone="teal"
            label="Total Sales Volume"
            value={fmtPrice(stats.totalRevenue)}
            subtitle={`From ${loading ? '…' : stats.totalCount} orders placed`}
            icon={<DollarSign className="h-5 w-5" />}
            loading={loading}
          />
          <StatCard
            tone="amber"
            label="Active Backlog"
            value={`${stats.activeCount} Orders`}
            subtitle="Awaiting review or item picking"
            icon={<Clock className="h-5 w-5" />}
            loading={loading}
          />
          <StatCard
            tone="sky"
            label="In Transit"
            value={`${stats.shippedCount} Shipments`}
            subtitle="Dispatched & tracked by carrier"
            icon={<Truck className="h-5 w-5" />}
            loading={loading}
          />
          <StatCard
            tone="emerald"
            label="Delivered Orders"
            value={`${stats.deliveredCount} Completed`}
            subtitle="Handed over to customers"
            icon={<CheckCircle className="h-5 w-5" />}
            loading={loading}
          />
        </div>

        {/* Main Orders Panel */}
        <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs">
          {/* Toolbar & Expandable Filters */}
          <div className="space-y-4 border-b border-slate-200/80 p-4 sm:p-6">
            <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
              {/* Search Bar */}
              <div className="relative flex-1 md:max-w-md">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <Input
                  placeholder="Search by order ID, customer, email, or AWB..."
                  className="h-10 rounded-xl border-slate-200 bg-slate-50/70 pl-10 pr-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#14B8A6] focus:bg-white focus:ring-2 focus:ring-[#14B8A6]/20"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:bg-slate-200/60 hover:text-slate-600"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              {/* Filter Toggle */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowFilters(!showFilters)}
                  className={`inline-flex h-10 items-center gap-2 rounded-xl border px-4 text-sm font-medium transition-colors ${
                    showFilters || isFiltersApplied
                      ? 'border-[#0F766E]/30 bg-[#0F766E]/5 text-[#0F766E]'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <Filter className="h-4 w-4" />
                  <span>Filters</span>
                  {isFiltersApplied && <span className="h-2 w-2 rounded-full bg-[#0F766E]" />}
                </button>
              </div>
            </div>

            {/* Expandable Advanced Filters */}
            <AnimatePresence>
              {showFilters && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.2 }}
                  className="overflow-hidden"
                >
                  <div className="mt-1 grid grid-cols-1 gap-4 rounded-xl border border-slate-200/80 bg-slate-50/80 p-4 sm:grid-cols-2 md:grid-cols-4">
                    <div className="space-y-1.5">
                      <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        <CreditCard className="h-3 w-3" /> Payment Status
                      </span>
                      <select
                        value={paymentFilter}
                        onChange={(e) => setPaymentFilter(e.target.value)}
                        className="h-10 w-full cursor-pointer rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 outline-none focus:border-[#14B8A6] focus:ring-2 focus:ring-[#14B8A6]/20"
                      >
                        <option value="all">All Statuses</option>
                        <option value="paid">Paid</option>
                        <option value="pending">Pending</option>
                        <option value="refunded">Refunded</option>
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        <Calendar className="h-3 w-3" /> Date Range
                      </span>
                      <select
                        value={dateFilter}
                        onChange={(e) => setDateFilter(e.target.value)}
                        className="h-10 w-full cursor-pointer rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 outline-none focus:border-[#14B8A6] focus:ring-2 focus:ring-[#14B8A6]/20"
                      >
                        <option value="all">All Dates</option>
                        <option value="today">Today</option>
                        <option value="7days">Last 7 Days</option>
                        <option value="30days">Last 30 Days</option>
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        Min Price ({currencySymbol})
                      </span>
                      <Input
                        type="number"
                        placeholder="Min amount"
                        value={minAmount}
                        onChange={(e) => setMinAmount(e.target.value)}
                        className="h-10 rounded-xl border-slate-200 bg-white text-slate-900"
                      />
                    </div>

                    <div className="flex flex-col justify-between space-y-1.5">
                      <div>
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                          Max Price ({currencySymbol})
                        </span>
                        <Input
                          type="number"
                          placeholder="Max amount"
                          value={maxAmount}
                          onChange={(e) => setMaxAmount(e.target.value)}
                          className="mt-1.5 h-10 rounded-xl border-slate-200 bg-white text-slate-900"
                        />
                      </div>
                      {isFiltersApplied && (
                        <button
                          type="button"
                          onClick={handleResetFilters}
                          className="self-end pt-1 text-xs font-semibold text-[#0F766E] hover:underline"
                        >
                          Reset Active Filters
                        </button>
                      )}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Status Tabs */}
            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
              <TabsList className="flex h-auto w-full justify-start gap-1 overflow-x-auto rounded-xl bg-slate-100/80 p-1 md:w-fit">
                {[
                  { key: 'all', label: 'All', dot: null },
                  { key: 'pending', label: 'Pending', dot: 'bg-amber-500' },
                  { key: 'processing', label: 'Processing', dot: 'bg-blue-500' },
                  { key: 'shipped', label: 'Shipped', dot: 'bg-cyan-500' },
                  { key: 'delivered', label: 'Delivered', dot: 'bg-emerald-500' },
                  { key: 'cancelled', label: 'Cancelled', dot: 'bg-rose-500' },
                ].map((tab) => (
                  <TabsTrigger
                    key={tab.key}
                    value={tab.key}
                    className="flex shrink-0 items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold text-slate-600 data-[state=active]:bg-white data-[state=active]:text-slate-900 data-[state=active]:shadow-xs"
                  >
                    {tab.dot && <span className={`h-1.5 w-1.5 rounded-full ${tab.dot}`} />}
                    <span>
                      {tab.label} ({getStatusCount(tab.key)})
                    </span>
                  </TabsTrigger>
                ))}
              </TabsList>

              <TabsContent value={activeTab} className="mt-4">
                <div className="admin-table-scroll overflow-x-auto rounded-xl border border-slate-200/80">
                  <Table className="min-w-[920px]">
                    <TableHeader className="bg-slate-50/90">
                      <TableRow className="border-b border-slate-200/80 hover:bg-transparent">
                        <TableHead className="py-3.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                          Order ID
                        </TableHead>
                        <TableHead className="py-3.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                          <button
                            type="button"
                            onClick={() =>
                              ordersTable
                                .getColumn('customer')
                                ?.toggleSorting(ordersTable.getColumn('customer')?.getIsSorted() === 'asc')
                            }
                            className="inline-flex items-center gap-1 font-semibold uppercase tracking-wider text-slate-500 hover:text-slate-900"
                          >
                            Customer <ArrowUpDown className="h-3 w-3" />
                          </button>
                        </TableHead>
                        <TableHead className="py-3.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                          <button
                            type="button"
                            onClick={() =>
                              ordersTable
                                .getColumn('date')
                                ?.toggleSorting(ordersTable.getColumn('date')?.getIsSorted() === 'asc')
                            }
                            className="inline-flex items-center gap-1 font-semibold uppercase tracking-wider text-slate-500 hover:text-slate-900"
                          >
                            Date <ArrowUpDown className="h-3 w-3" />
                          </button>
                        </TableHead>
                        <TableHead className="py-3.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                          Items
                        </TableHead>
                        <TableHead className="py-3.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                          <button
                            type="button"
                            onClick={() =>
                              ordersTable
                                .getColumn('amount')
                                ?.toggleSorting(ordersTable.getColumn('amount')?.getIsSorted() === 'asc')
                            }
                            className="inline-flex items-center gap-1 font-semibold uppercase tracking-wider text-slate-500 hover:text-slate-900"
                          >
                            Amount <ArrowUpDown className="h-3 w-3" />
                          </button>
                        </TableHead>
                        <TableHead className="py-3.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                          Payment
                        </TableHead>
                        <TableHead className="py-3.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                          Status
                        </TableHead>
                        <TableHead className="py-3.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                          Tracking
                        </TableHead>
                        <TableHead className="py-3.5 text-right text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                          Actions
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {loading ? (
                        Array.from({ length: 6 }).map((_, i) => (
                          <TableRow key={i} className="border-b border-slate-100">
                            {Array.from({ length: 9 }).map((__, j) => (
                              <TableCell key={j} className="py-4">
                                <div className="h-4 animate-pulse rounded bg-slate-200/70" />
                              </TableCell>
                            ))}
                          </TableRow>
                        ))
                      ) : error ? (
                        <TableRow>
                          <TableCell colSpan={9} className="py-14 text-center">
                            <div className="flex flex-col items-center justify-center space-y-3">
                              <AlertCircle className="h-8 w-8 text-rose-500" />
                              <p className="text-sm font-semibold text-slate-700">{error}</p>
                              <button
                                type="button"
                                onClick={() => void fetchOrders(false)}
                                className="rounded-lg bg-[#0F766E]/10 px-3.5 py-1.5 text-xs font-semibold text-[#0F766E] hover:bg-[#0F766E]/20"
                              >
                                Retry
                              </button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ) : filteredOrders.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={9} className="py-14 text-center">
                            <div className="flex flex-col items-center justify-center space-y-2">
                              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                                <Package className="h-6 w-6" />
                              </div>
                              <p className="text-sm font-semibold text-slate-800">
                                No matching orders found
                              </p>
                              <p className="text-xs text-slate-500">
                                Try adjusting your search query, status tab, or active filters.
                              </p>
                            </div>
                          </TableCell>
                        </TableRow>
                      ) : (
                        ordersTable.getRowModel().rows.map((row) => {
                          const order = row.original;
                          const statusInfo = getStatusInfo(order.status);
                          const StatusIcon = statusInfo.icon;
                          const avatarColor = getAvatarColor(order.customer);

                          return (
                            <TableRow
                              key={row.id}
                              onClick={() => setSelectedOrder(order)}
                              className="group/row cursor-pointer border-b border-slate-100 transition-colors hover:bg-slate-50/80"
                            >
                              <TableCell className="py-4">
                                <span className="select-all rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono text-xs font-bold text-slate-800 transition-colors group-hover/row:border-[#0F766E]/30">
                                  {order.id}
                                </span>
                              </TableCell>

                              <TableCell className="py-4">
                                <div className="flex items-center gap-3">
                                  <Avatar className="h-9 w-9 rounded-lg">
                                    <AvatarFallback
                                      className={`${avatarColor} rounded-lg text-xs font-bold`}
                                    >
                                      {getAvatarFallback(order.customer)}
                                    </AvatarFallback>
                                  </Avatar>
                                  <div className="flex min-w-0 flex-col">
                                    <p className="max-w-[160px] truncate text-sm font-semibold text-slate-900">
                                      {order.customer}
                                    </p>
                                    <p className="max-w-[160px] truncate text-xs text-slate-500">
                                      {order.email || '—'}
                                    </p>
                                  </div>
                                </div>
                              </TableCell>

                              <TableCell className="py-4 text-xs text-slate-600">
                                {order.date}
                              </TableCell>

                              <TableCell className="py-4 text-xs font-medium text-slate-600">
                                <div className="flex items-center gap-1.5">
                                  <Package className="h-3.5 w-3.5 text-slate-400" />
                                  <span>
                                    {order.items} {order.items === 1 ? 'item' : 'items'}
                                  </span>
                                </div>
                              </TableCell>

                              <TableCell className="py-4 text-sm font-bold text-slate-900">
                                {fmtPrice(order.amount)}
                              </TableCell>

                              <TableCell className="py-4">
                                <div className="flex items-center gap-1.5">
                                  <span
                                    className={`h-2 w-2 rounded-full ${
                                      order.paymentStatus === 'paid'
                                        ? 'bg-emerald-500'
                                        : order.paymentStatus === 'pending'
                                          ? 'bg-amber-500'
                                          : 'bg-rose-500'
                                    }`}
                                  />
                                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-700">
                                    {order.paymentStatus}
                                  </span>
                                </div>
                              </TableCell>

                              <TableCell className="py-4">
                                <span
                                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${statusInfo.color}`}
                                >
                                  <StatusIcon className="h-3 w-3 shrink-0" />
                                  {statusInfo.label}
                                </span>
                              </TableCell>

                              <TableCell className="py-4">
                                {order.trackingNumber ? (
                                  <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-xs font-semibold text-slate-700">
                                    {order.trackingNumber}
                                  </span>
                                ) : (
                                  <span className="text-xs italic text-slate-400">—</span>
                                )}
                              </TableCell>

                              <TableCell
                                className="py-4 text-right"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <DropdownMenu>
                                  <DropdownMenuTrigger
                                    render={
                                      <div className="ml-auto flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-transparent text-slate-500 transition-colors hover:border-slate-200 hover:bg-slate-100 hover:text-slate-900">
                                        <MoreVertical className="h-4 w-4" />
                                      </div>
                                    }
                                  />
                                  <DropdownMenuContent
                                    align="end"
                                    className="w-52 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg"
                                  >
                                    <DropdownMenuItem
                                      onClick={() => setSelectedOrder(order)}
                                      className="cursor-pointer rounded-lg px-2.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100"
                                    >
                                      <Eye className="mr-2 h-3.5 w-3.5 text-[#0F766E]" />
                                      Quick Preview
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                      onClick={() => handleDownloadInvoice(order)}
                                      className="cursor-pointer rounded-lg px-2.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100"
                                    >
                                      <Download className="mr-2 h-3.5 w-3.5 text-[#0F766E]" />
                                      Download Tax Invoice
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                      onClick={() => handlePrintInvoice(order)}
                                      className="cursor-pointer rounded-lg px-2.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100"
                                    >
                                      <Printer className="mr-2 h-3.5 w-3.5 text-[#0F766E]" />
                                      Print Invoice / PDF
                                    </DropdownMenuItem>
                                    <div className="my-1 h-px bg-slate-100" />
                                    {order.status === 'pending' && (
                                      <DropdownMenuItem
                                        onClick={() => void handleUpdateStatus(order.id, 'processing')}
                                        className="cursor-pointer rounded-lg px-2.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100"
                                      >
                                        <Package className="mr-2 h-3.5 w-3.5 text-blue-600" />
                                        Process Order
                                      </DropdownMenuItem>
                                    )}
                                    {order.status === 'processing' && (
                                      <DropdownMenuItem
                                        onClick={() => openShipModalForOrder(order)}
                                        className="cursor-pointer rounded-lg px-2.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100"
                                      >
                                        <Truck className="mr-2 h-3.5 w-3.5 text-cyan-600" />
                                        Ship Order
                                      </DropdownMenuItem>
                                    )}
                                    {order.status === 'shipped' && (
                                      <>
                                        <DropdownMenuItem
                                          onClick={() => openShipModalForOrder(order)}
                                          className="cursor-pointer rounded-lg px-2.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100"
                                        >
                                          <Edit className="mr-2 h-3.5 w-3.5 text-cyan-600" />
                                          Edit Tracking Details
                                        </DropdownMenuItem>
                                        <DropdownMenuItem
                                          onClick={() => void handleUpdateStatus(order.id, 'delivered')}
                                          className="cursor-pointer rounded-lg px-2.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100"
                                        >
                                          <CheckCircle className="mr-2 h-3.5 w-3.5 text-emerald-600" />
                                          Deliver Order
                                        </DropdownMenuItem>
                                      </>
                                    )}
                                    {order.status !== 'delivered' && order.status !== 'cancelled' && (
                                      <DropdownMenuItem
                                        onClick={() => void handleUpdateStatus(order.id, 'cancelled')}
                                        className="cursor-pointer rounded-lg px-2.5 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50"
                                      >
                                        <XCircle className="mr-2 h-3.5 w-3.5 text-rose-600" />
                                        Cancel Order
                                      </DropdownMenuItem>
                                    )}
                                  </DropdownMenuContent>
                                </DropdownMenu>
                              </TableCell>
                            </TableRow>
                          );
                        })
                      )}
                    </TableBody>
                  </Table>
                </div>

                {/* Pagination Footer */}
                {filteredOrders.length > 0 && (
                  <div className="mt-4 flex items-center justify-between rounded-xl border border-slate-200/80 bg-slate-50/70 px-4 py-2.5 text-xs">
                    <span className="font-semibold text-slate-600">
                      Page {ordersTable.getState().pagination.pageIndex + 1} of{' '}
                      {ordersTable.getPageCount() || 1} &bull; {filteredOrders.length} orders
                    </span>
                    <div className="flex items-center gap-1.5">
                      <Button
                        variant="outline"
                        size="icon"
                        className="h-8 w-8 rounded-lg border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
                        onClick={() => ordersTable.previousPage()}
                        disabled={!ordersTable.getCanPreviousPage()}
                      >
                        <ChevronLeft className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="outline"
                        size="icon"
                        className="h-8 w-8 rounded-lg border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
                        onClick={() => ordersTable.nextPage()}
                        disabled={!ordersTable.getCanNextPage()}
                      >
                        <ChevronRight className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                )}
              </TabsContent>
            </Tabs>
          </div>
        </div>

        {/* Right-Side Order Quick View Slide-Over Drawer */}
        <Sheet
          open={selectedOrder !== null}
          onOpenChange={(open) => {
            if (!open) setSelectedOrder(null);
          }}
        >
          <SheetContent
            side="right"
            className="flex h-full w-full flex-col overflow-hidden border-l border-slate-200 bg-white p-0 sm:max-w-xl"
          >
            {selectedOrder && (
              <>
                {/* Sticky Drawer Header */}
                <div className="flex flex-col gap-3 border-b border-slate-200/80 bg-slate-50/60 p-6">
                  <div className="flex items-center justify-between pr-8">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="select-all rounded-lg border border-slate-200 bg-white px-3 py-1 font-mono text-sm font-bold text-slate-900">
                        {selectedOrder.id}
                      </span>
                      {(() => {
                        const sInfo = getStatusInfo(selectedOrder.status);
                        return (
                          <span
                            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${sInfo.color}`}
                          >
                            {sInfo.label}
                          </span>
                        );
                      })()}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Button
                        onClick={() => handlePrintInvoice(selectedOrder)}
                        variant="outline"
                        size="icon"
                        className="h-9 w-9 cursor-pointer rounded-xl border-slate-200 bg-white hover:bg-slate-100"
                        title="Print Tax Invoice"
                      >
                        <Printer className="h-4 w-4 text-[#0F766E]" />
                      </Button>
                      <Button
                        onClick={() => handleDownloadInvoice(selectedOrder)}
                        variant="outline"
                        size="icon"
                        className="h-9 w-9 cursor-pointer rounded-xl border-slate-200 bg-white hover:bg-slate-100"
                        title="Download Tax Invoice"
                      >
                        <Download className="h-4 w-4 text-[#0F766E]" />
                      </Button>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <Calendar className="h-3.5 w-3.5" />
                    <span>Placed on {selectedOrder.date}</span>
                  </div>
                </div>

                {/* Scrollable Body */}
                <ScrollArea className="h-full flex-1 p-6">
                  <div className="space-y-6">
                    {/* Order Progress Timeline */}
                    <div className="space-y-4">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                        Order Progress Timeline
                      </h3>

                      <div className="relative space-y-6 pl-8 pt-1">
                        <div className="absolute bottom-3 left-[11px] top-3 w-0.5 bg-slate-200" />

                        {/* Step 1: Placed */}
                        <div className="relative flex gap-4">
                          <div
                            className={`absolute -left-[28px] flex h-6 w-6 items-center justify-center rounded-full border-2 text-xs font-bold ${
                              ['pending', 'processing', 'shipped', 'delivered'].includes(
                                selectedOrder.status
                              )
                                ? 'border-emerald-500 bg-emerald-500 text-white'
                                : 'border-slate-300 bg-white text-slate-400'
                            }`}
                          >
                            ✓
                          </div>
                          <div className="flex flex-col">
                            <span className="text-sm font-semibold text-slate-900">
                              Order Placed
                            </span>
                            <span className="mt-0.5 text-xs text-slate-500">
                              Customer placed order on {selectedOrder.date}
                            </span>
                          </div>
                        </div>

                        {/* Step 2: Processing */}
                        <div className="relative flex gap-4">
                          <div
                            className={`absolute -left-[28px] flex h-6 w-6 items-center justify-center rounded-full border-2 text-xs font-bold ${
                              ['processing', 'shipped', 'delivered'].includes(selectedOrder.status)
                                ? 'border-emerald-500 bg-emerald-500 text-white'
                                : selectedOrder.status === 'pending'
                                  ? 'animate-pulse border-amber-500 bg-white text-amber-600'
                                  : 'border-slate-300 bg-white text-slate-400'
                            }`}
                          >
                            {['processing', 'shipped', 'delivered'].includes(selectedOrder.status)
                              ? '✓'
                              : '2'}
                          </div>
                          <div className="flex flex-col">
                            <span className="text-sm font-semibold text-slate-900">
                              Payment &amp; Processing
                            </span>
                            <span className="mt-0.5 text-xs text-slate-500">
                              {['processing', 'shipped', 'delivered'].includes(selectedOrder.status)
                                ? 'Payment cleared and items packed for dispatch'
                                : 'Awaiting administrator verification and picking'}
                            </span>
                          </div>
                        </div>

                        {/* Step 3: Shipped */}
                        <div className="relative flex gap-4">
                          <div
                            className={`absolute -left-[28px] flex h-6 w-6 items-center justify-center rounded-full border-2 text-xs font-bold ${
                              ['shipped', 'delivered'].includes(selectedOrder.status)
                                ? 'border-emerald-500 bg-emerald-500 text-white'
                                : selectedOrder.status === 'processing'
                                  ? 'animate-pulse border-blue-500 bg-white text-blue-600'
                                  : 'border-slate-300 bg-white text-slate-400'
                            }`}
                          >
                            {['shipped', 'delivered'].includes(selectedOrder.status) ? '✓' : '3'}
                          </div>
                          <div className="flex flex-col">
                            <span className="text-sm font-semibold text-slate-900">
                              Shipped / Dispatched
                            </span>
                            <div className="mt-0.5 space-y-1 text-xs text-slate-500">
                              {['shipped', 'delivered'].includes(selectedOrder.status) ? (
                                <>
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span>
                                      {selectedOrder.courierName
                                        ? `Courier: ${selectedOrder.courierName} • `
                                        : ''}
                                      AWB:{' '}
                                      <span className="font-mono font-semibold text-slate-900">
                                        {selectedOrder.awbNumber || selectedOrder.trackingNumber}
                                      </span>
                                    </span>
                                    {(selectedOrder.awbNumber || selectedOrder.trackingNumber) && (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          void navigator.clipboard.writeText(
                                            selectedOrder.awbNumber || selectedOrder.trackingNumber
                                          );
                                          toast.success('AWB copied');
                                        }}
                                        className="inline-flex cursor-pointer items-center gap-1 rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                                      >
                                        <Copy className="h-3 w-3" /> Copy
                                      </button>
                                    )}
                                  </div>
                                  {selectedOrder.trackingUrl && (
                                    <a
                                      href={selectedOrder.trackingUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center gap-1 font-medium text-[#0F766E] hover:underline"
                                    >
                                      Track Shipment <ExternalLink className="h-3 w-3" />
                                    </a>
                                  )}
                                </>
                              ) : (
                                <span>Awaiting dispatch scheduling</span>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Step 4: Delivered */}
                        <div className="relative flex gap-4">
                          <div
                            className={`absolute -left-[28px] flex h-6 w-6 items-center justify-center rounded-full border-2 text-xs font-bold ${
                              selectedOrder.status === 'delivered'
                                ? 'border-emerald-500 bg-emerald-500 text-white'
                                : selectedOrder.status === 'shipped'
                                  ? 'animate-pulse border-cyan-500 bg-white text-cyan-600'
                                  : 'border-slate-300 bg-white text-slate-400'
                            }`}
                          >
                            {selectedOrder.status === 'delivered' ? '✓' : '4'}
                          </div>
                          <div className="flex flex-col">
                            <span className="text-sm font-semibold text-slate-900">Delivered</span>
                            <span className="mt-0.5 text-xs text-slate-500">
                              {selectedOrder.status === 'delivered'
                                ? 'Successfully received by customer'
                                : 'Pending carrier delivery confirmation'}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="h-px bg-slate-200/80" />

                    {/* Customer & Seller Cards */}
                    <div className="space-y-4">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                        Customer &amp; Fulfillment Details
                      </h3>
                      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                        <div className="space-y-2.5 rounded-xl border border-slate-200/80 bg-slate-50/70 p-4">
                          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                            <User className="h-4 w-4 text-[#0F766E]" />
                            <span>{selectedOrder.customer}</span>
                          </div>
                          <div className="flex items-center gap-2 text-xs text-slate-600">
                            <Mail className="h-3.5 w-3.5 text-slate-400" />
                            <span className="truncate">{selectedOrder.email || '—'}</span>
                          </div>
                          <div className="flex items-center gap-2 text-xs text-slate-600">
                            <CreditCard className="h-3.5 w-3.5 text-slate-400" />
                            <span>Phone: {selectedOrder.phone || '—'}</span>
                          </div>
                        </div>

                        <div className="space-y-2 rounded-xl border border-slate-200/80 bg-slate-50/70 p-4">
                          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                            <MapPin className="h-4 w-4 text-[#0F766E]" />
                            <span>Delivery Destination</span>
                          </div>
                          <p className="text-xs leading-relaxed text-slate-600">
                            {selectedOrder.address}
                          </p>
                        </div>

                        <div className="space-y-2 rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 md:col-span-2">
                          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                            <Building2 className="h-4 w-4 text-[#0F766E]" />
                            <span>Sold By (Seller Details)</span>
                          </div>
                          <div className="grid grid-cols-1 gap-2 text-xs text-slate-600 sm:grid-cols-2">
                            <div>
                              <p className="text-sm font-bold text-slate-900">
                                {normalizeSellerName(
                                  selectedOrder.sellerNameSnapshot || selectedOrder.sellerName
                                )}
                              </p>
                              <p>{selectedOrder.sellerAddressSnapshot || SELLER_CONFIG.fullAddress}</p>
                            </div>
                            <div className="space-y-0.5">
                              <p className="font-mono font-bold text-[#0F766E]">
                                GSTIN: {selectedOrder.sellerGstNumber || SELLER_CONFIG.gstin}
                              </p>
                              <p>Email: {SELLER_CONFIG.supportEmail}</p>
                              <p>
                                Contact:{' '}
                                {selectedOrder.sellerContactSnapshot || SELLER_CONFIG.contactNumber}
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="h-px bg-slate-200/80" />

                    {/* Receipt Breakdown */}
                    <div className="space-y-4">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                        Receipt Breakdown
                      </h3>
                      <div className="divide-y divide-slate-200/80 overflow-hidden rounded-xl border border-slate-200/80 bg-white">
                        {getOrderItems(selectedOrder).map((item, idx) => (
                          <div key={idx} className="flex items-center justify-between p-4">
                            <div className="flex flex-col gap-1">
                              <span className="text-sm font-semibold text-slate-900">
                                {item.name}
                              </span>
                              <div className="flex items-center gap-2 text-xs text-slate-500">
                                <span>Size: {item.size}</span>
                                <span className="h-1 w-1 rounded-full bg-slate-300" />
                                <span>Color: {item.color}</span>
                              </div>
                            </div>
                            <div className="flex items-center gap-5">
                              <span className="text-xs text-slate-500">Qty: {item.quantity}</span>
                              <span className="text-sm font-bold text-slate-900">
                                {fmtPrice(item.price * item.quantity)}
                              </span>
                            </div>
                          </div>
                        ))}

                        <div className="space-y-2 bg-slate-50/80 p-4 text-xs">
                          <div className="flex justify-between text-slate-600">
                            <span>Subtotal</span>
                            <span>
                              {fmtPrice(
                                selectedOrder.subtotal ||
                                  Math.max(
                                    0,
                                    selectedOrder.amount -
                                      (selectedOrder.shippingFee || 0) -
                                      (selectedOrder.taxAmount || 0)
                                  )
                              )}
                            </span>
                          </div>
                          <div className="flex justify-between text-slate-600">
                            <span>Shipping Fee</span>
                            <span>
                              {selectedOrder.shippingFee > 0
                                ? fmtPrice(selectedOrder.shippingFee)
                                : 'Free'}
                            </span>
                          </div>
                          <div className="my-1 flex justify-between border-y border-slate-200 py-1.5 font-semibold text-slate-800">
                            <span>Tax / GST</span>
                            <span>{fmtPrice(selectedOrder.taxAmount || 0)}</span>
                          </div>
                          <div className="flex justify-between pt-1 text-sm font-bold text-slate-900">
                            <span>Grand Total</span>
                            <span className="text-base text-[#0F766E]">
                              {fmtPrice(selectedOrder.amount)}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </ScrollArea>

                {/* Sticky Drawer Footer */}
                <div className="z-10 flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 bg-slate-50/80 p-4 sm:px-6">
                  <div className="flex items-center gap-1.5 text-xs text-slate-500">
                    {selectedOrder.status !== 'cancelled' && selectedOrder.status !== 'delivered' ? (
                      <>
                        <AlertCircle className="h-4 w-4 text-[#0F766E]" />
                        <span>Available pipeline actions</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle className="h-4 w-4 text-emerald-600" />
                        <span>Order workflow finalized</span>
                      </>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Button
                      onClick={() => handleDownloadReceipt(selectedOrder)}
                      variant="outline"
                      className="h-9 cursor-pointer rounded-xl border-emerald-200 bg-white px-3 text-xs font-semibold text-emerald-700 hover:bg-emerald-50"
                    >
                      <Receipt className="mr-1.5 h-3.5 w-3.5" /> Receipt
                    </Button>
                    <Button
                      onClick={() => handleDownloadInvoice(selectedOrder)}
                      variant="outline"
                      className="h-9 cursor-pointer rounded-xl border-[#0F766E]/30 bg-white px-3 text-xs font-semibold text-[#0F766E] hover:bg-[#0F766E]/5"
                    >
                      <Download className="mr-1.5 h-3.5 w-3.5" /> Tax Invoice
                    </Button>

                    {selectedOrder.status === 'pending' && (
                      <Button
                        onClick={() => void handleUpdateStatus(selectedOrder.id, 'processing')}
                        className="h-9 rounded-xl bg-blue-600 px-3.5 text-xs font-semibold text-white hover:bg-blue-700"
                      >
                        <Package className="mr-1.5 h-3.5 w-3.5" /> Approve &amp; Pick
                      </Button>
                    )}

                    {selectedOrder.status === 'processing' && (
                      <Button
                        onClick={() => openShipModalForOrder(selectedOrder)}
                        className="h-9 rounded-xl bg-[#0F766E] px-3.5 text-xs font-semibold text-white hover:bg-[#0D655E]"
                      >
                        <Truck className="mr-1.5 h-3.5 w-3.5" /> Ship Order
                      </Button>
                    )}

                    {selectedOrder.status === 'shipped' && (
                      <>
                        <Button
                          onClick={() => openShipModalForOrder(selectedOrder)}
                          variant="outline"
                          className="h-9 rounded-xl border-cyan-200 bg-white px-3 text-xs font-semibold text-cyan-700 hover:bg-cyan-50"
                        >
                          <Edit className="mr-1.5 h-3.5 w-3.5" /> Edit Tracking
                        </Button>
                        <Button
                          onClick={() => void handleUpdateStatus(selectedOrder.id, 'delivered')}
                          className="h-9 rounded-xl bg-emerald-600 px-3.5 text-xs font-semibold text-white hover:bg-emerald-700"
                        >
                          <CheckCircle className="mr-1.5 h-3.5 w-3.5" /> Complete Delivery
                        </Button>
                      </>
                    )}

                    {selectedOrder.status !== 'delivered' && selectedOrder.status !== 'cancelled' && (
                      <Button
                        variant="ghost"
                        onClick={() => void handleUpdateStatus(selectedOrder.id, 'cancelled')}
                        className="h-9 rounded-xl px-3 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                      >
                        <XCircle className="mr-1.5 h-3.5 w-3.5" /> Cancel
                      </Button>
                    )}
                  </div>
                </div>
              </>
            )}
          </SheetContent>
        </Sheet>

        {/* Ship Order / Edit Tracking Modal */}
        {shipModalOpen && shippingOrder && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs">
            <div className="w-full max-w-md space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
              <div className="flex items-center justify-between border-b border-slate-200/80 pb-3">
                <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0F766E]/10 text-[#0F766E]">
                    <Truck className="h-4 w-4" />
                  </div>
                  <span>
                    {shippingOrder.status === 'shipped' ? 'Edit Tracking Details' : 'Ship Order'}
                  </span>
                </h3>
                <button
                  type="button"
                  onClick={() => setShipModalOpen(false)}
                  aria-label="Close modal"
                  className="cursor-pointer rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form onSubmit={handleShipSubmit} className="space-y-4 text-sm">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
                    Shipping / Logistics Company *
                  </label>
                  <select
                    value={shipCourier}
                    onChange={(e) => setShipCourier(e.target.value)}
                    className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-900 focus:border-[#14B8A6] focus:outline-none focus:ring-2 focus:ring-[#14B8A6]/20"
                  >
                    <option value="Delhivery">Delhivery</option>
                    <option value="Bluedart">Bluedart</option>
                    <option value="DTDC">DTDC</option>
                    <option value="India Post">India Post (Speed Post)</option>
                    <option value="Ecom Express">Ecom Express</option>
                    <option value="Shiprocket">Shiprocket</option>
                    <option value="XpressBees">XpressBees</option>
                    <option value="Other">Other Courier</option>
                  </select>
                </div>

                {shipCourier === 'Other' && (
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
                      Enter Courier Name *
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Professional Couriers"
                      value={shipCustomCourier}
                      onChange={(e) => setShipCustomCourier(e.target.value)}
                      className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-[#14B8A6] focus:outline-none focus:ring-2 focus:ring-[#14B8A6]/20"
                      required
                    />
                  </div>
                )}

                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
                    AWB Number *
                  </label>
                  <input
                    type="text"
                    placeholder="Enter AWB or Consignment Number"
                    value={shipAwb}
                    onChange={(e) => setShipAwb(e.target.value)}
                    className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 font-mono text-sm text-slate-900 focus:border-[#14B8A6] focus:outline-none focus:ring-2 focus:ring-[#14B8A6]/20"
                    required
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
                    Tracking URL (Optional)
                  </label>
                  <input
                    type="url"
                    placeholder="https://... (leave blank to auto-generate)"
                    value={shipTrackingUrl}
                    onChange={(e) => setShipTrackingUrl(e.target.value)}
                    className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs text-slate-900 focus:border-[#14B8A6] focus:outline-none focus:ring-2 focus:ring-[#14B8A6]/20"
                  />
                </div>

                <div className="flex gap-2.5 pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setShipModalOpen(false)}
                    className="h-10 flex-1 cursor-pointer rounded-xl border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={submittingShip}
                    className="h-10 flex-1 cursor-pointer rounded-xl bg-[#0F766E] font-semibold text-white hover:bg-[#0D655E]"
                  >
                    {submittingShip ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : null}
                    {shippingOrder.status === 'shipped' ? 'Update Tracking' : 'Ship Order'}
                  </Button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
