//app/dashboard/admin/components/orderDetailsPanel.tsx

import { useState } from "react";
import { formatCurrency, formatDate } from "@/src/lib/utils/orderUtils";
import { Order } from "@/src/types/order";
import {
  Mail,
  Phone,
  Truck,
  Bike,
  Printer,
  MapPin,
  List,
  Calendar,
  DollarSign as LuDollarSign,
  User as LuUser,
  Box as LuBox,
  X as CloseIcon,
  Clock,
  CheckCircle,
  UserCheck,
  Navigation,
  Car,
  CalendarCheck,
} from "lucide-react";
import {
  FiFileText,
  FiBox,
} from "react-icons/fi";
import { IoWalletOutline } from "react-icons/io5";

interface OrderDetailsPanelProps {
  order: Order;
  onGenerateInvoice?: () => void;
  onTrackShipping: () => void;
  onStatusUpdate: (status: string) => void;
}

export function OrderDetailsPanel({
  order,
}: OrderDetailsPanelProps) {
  // State to control the Invoice Modal
  const [showInvoice, setShowInvoice] = useState(false);

  const handlePrintClick = () => {
    if (order.status === "delivered") {
      setShowInvoice(true);
    }
  };

  return (
    <>
      <div className="bg-white rounded-2xl border border-slate-100 shadow-lg sm:shadow-2xl shadow-slate-200/50 mx-2 sm:mx-0">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-0">
          {/* LEFT COLUMN: Order Info & Customer/Shipping */}
          <div className="lg:col-span-2 p-4 sm:p-6 lg:p-8 border-b lg:border-b-0 lg:border-r border-slate-100/70 space-y-6 sm:space-y-8">
            <div className="flex items-center justify-between">
              <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2 sm:gap-3 border-b border-slate-100 pb-3 w-full">
                <FiFileText className="w-5 h-5 sm:w-6 sm:h-6 text-emerald-600" />
                <span className="truncate">Order Detail Overview</span>
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
              {/* Transaction Details Card */}
              <InfoCard
                title="Transaction Details"
                icon={LuDollarSign}
                items={[
                  { label: "Order Number", value: `#${order.order_number}` },
                  { label: "Date Placed", value: formatDate(order.created_at), icon: Calendar },
                  { label: "Total Items", value: `${order.total_items} units`, icon: LuBox },
                  { label: "Order Value", value: formatCurrency(order.total_amount), icon: IoWalletOutline },
                  {
                    label: "Delivery Method",
                    value: order.delivery_method ? order.delivery_method.replace("_", " ") : "Not Selected",
                    icon: order.delivery_method === "own_driver" ? Bike : Truck,
                  },
                ]}
              />

              {/* Recipient & Logistics Card */}
              <InfoCard
                title="Recipient & Logistics"
                icon={LuUser}
                items={[
                  { label: "Full Name", value: order.user_info?.full_name || "N/A" },
                  { label: "Email Address", value: order.user_info?.email, icon: Mail },
                  { label: "Phone Number", value: order.user_info?.phone, icon: Phone },
                  {
                    label: "Shipping Address",
                    value: order.shipping_address?.full_address || "No address provided",
                    icon: MapPin,
                  },
                ]}
              />
            </div>

            {/* DRIVER INFORMATION SECTION - Only show if driver exists */}
            {order.driver_info && (
              <div className="mt-6">
                <DriverInfoCard driver={order.driver_info} />
              </div>
            )}
          </div>

          {/* RIGHT COLUMN: Items Summary & Actions */}
          <div className="lg:col-span-1 bg-slate-900/95 p-4 sm:p-6 lg:p-8 border-t lg:border-t-0 lg:border-l border-slate-700">
            <OrderItemsCard
              order={order}
              onGenerateInvoice={handlePrintClick}
            />
          </div>
        </div>
      </div>

      {/* INVOICE MODAL */}
      {showInvoice && (
        <InvoiceModal order={order} onClose={() => setShowInvoice(false)} />
      )}
    </>
  );
}

// --- InfoCard Component ---
interface InfoCardItem {
  label: string;
  value: string | number | undefined | null;
  icon?: React.ComponentType<{ className?: string }>;
}

interface InfoCardProps {
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  items: InfoCardItem[];
}

const InfoCard = ({ title, icon: Icon, items }: InfoCardProps) => (
  <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-6 shadow-lg h-full flex flex-col">
    <h3 className="font-bold text-slate-900 text-lg sm:text-xl mb-3 sm:mb-4 border-b border-slate-100 pb-2 flex items-center gap-2">
      <Icon className="w-5 h-5 sm:w-6 sm:h-6 text-emerald-600" />
      <span className="truncate">{title}</span>
    </h3>
    <div className="space-y-2 sm:space-y-3 flex-1">
      {items.map(
        (item, index) =>
          item.value && (
            <div
              key={index}
              className="flex flex-col xs:flex-row justify-between items-start xs:items-center bg-slate-50/70 p-2 sm:p-3 rounded-lg sm:rounded-xl border border-slate-100"
            >
              <p className="text-xs text-slate-500 font-medium uppercase tracking-wider shrink-0 mr-2 sm:mr-4 mb-1 xs:mb-0 w-full xs:w-auto min-w-[120px]">
                {item.label}
              </p>
              <div className="font-semibold text-slate-800 text-sm flex items-start xs:items-center gap-1 sm:gap-2 text-left xs:text-right w-full xs:w-auto">
                {item.icon && (
                  <item.icon className={`w-3 h-3 sm:w-4 sm:h-4 text-amber-500 shrink-0 ${item.label === "Shipping Address" ? 'mt-1 xs:mt-0' : ''}`} />
                )}
                <span className={`
                  font-mono w-full xs:w-auto
                  ${(item.label === "Email Address" || item.label === "Phone Number")
                    ? 'truncate max-w-[200px] sm:max-w-none'
                    : 'wrap-break-word overflow-wrap-anywhere'}
                  ${item.label === "Shipping Address" ? 'text-xs sm:text-sm' : ''}
                `}>
                  {item.value}
                </span>
              </div>
            </div>
          )
      )}
    </div>
  </div>
);

// --- DriverInfoCard Component ---
interface DriverInfoCardProps {
  driver: any;
}

const DriverInfoCard = ({ driver }: DriverInfoCardProps) => {
  const getStatusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'delivered': return 'bg-emerald-100 text-emerald-800 border-emerald-200';
      case 'assigned': return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'picked_up': return 'bg-amber-100 text-amber-800 border-amber-200';
      case 'in_transit': return 'bg-purple-100 text-purple-800 border-purple-200';
      default: return 'bg-slate-100 text-slate-800 border-slate-200';
    }
  };

  const formatDriverStatus = (status: string) => {
    if (!status) return 'N/A';
    return status.charAt(0).toUpperCase() + status.slice(1).replace('_', ' ');
  };

  return (
    <div className="bg-linear-to-r from-blue-50 to-indigo-50 rounded-xl border border-blue-200 p-4 sm:p-6 shadow-lg">
      <h3 className="font-bold text-slate-900 text-lg sm:text-xl mb-4 border-b border-blue-100 pb-2 flex items-center gap-2">
        <UserCheck className="w-5 h-5 sm:w-6 sm:h-6 text-blue-600" />
        <span>Driver Information</span>
        <span className={`ml-auto px-3 py-1 rounded-full text-xs font-semibold border ${getStatusColor(driver.status)}`}>
          {formatDriverStatus(driver.status)}
        </span>
      </h3>
      
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Driver Basic Info */}
        <div className="space-y-3">
          <div className="flex items-center justify-between p-3 bg-white/80 rounded-lg border border-blue-100">
            <span className="text-sm text-slate-600 font-medium">Driver Name</span>
            <span className="font-semibold text-slate-900 flex items-center gap-1">
              <UserCheck className="w-4 h-4 text-blue-500" />
              {driver.name || 'N/A'}
            </span>
          </div>
          
          <div className="flex items-center justify-between p-3 bg-white/80 rounded-lg border border-blue-100">
            <span className="text-sm text-slate-600 font-medium">Phone</span>
            <span className="font-semibold text-slate-900 flex items-center gap-1">
              <Phone className="w-4 h-4 text-blue-500" />
              {driver.phone || 'N/A'}
            </span>
          </div>
          
          <div className="flex items-center justify-between p-3 bg-white/80 rounded-lg border border-blue-100">
            <span className="text-sm text-slate-600 font-medium">Vehicle Type</span>
            <span className="font-semibold text-slate-900 flex items-center gap-1">
              <Car className="w-4 h-4 text-blue-500" />
              {driver.vehicle_type || 'N/A'}
            </span>
          </div>
          
          <div className="flex items-center justify-between p-3 bg-white/80 rounded-lg border border-blue-100">
            <span className="text-sm text-slate-600 font-medium">Vehicle No.</span>
            <span className="font-semibold text-slate-900 flex items-center gap-1">
              <Navigation className="w-4 h-4 text-blue-500" />
              {driver.vehicle_number || 'N/A'}
            </span>
          </div>
        </div>
        
        {/* Delivery Timeline */}
        <div className="space-y-3">
          <div className="flex items-center justify-between p-3 bg-white/80 rounded-lg border border-blue-100">
            <span className="text-sm text-slate-600 font-medium">Assigned At</span>
            <span className="font-medium text-slate-700 text-xs flex items-center gap-1">
              <CalendarCheck className="w-3 h-3 text-blue-500" />
              {driver.assigned_at ? formatDate(driver.assigned_at) : 'Not assigned'}
            </span>
          </div>
          
          <div className="flex items-center justify-between p-3 bg-white/80 rounded-lg border border-blue-100">
            <span className="text-sm text-slate-600 font-medium">Picked Up At</span>
            <span className="font-medium text-slate-700 text-xs flex items-center gap-1">
              {driver.picked_up_at ? (
                <>
                  <CheckCircle className="w-3 h-3 text-emerald-500" />
                  {formatDate(driver.picked_up_at)}
                </>
              ) : (
                <>
                  <Clock className="w-3 h-3 text-amber-500" />
                  'Not picked up yet'
                </>
              )}
            </span>
          </div>
          
          <div className="flex items-center justify-between p-3 bg-white/80 rounded-lg border border-blue-100">
            <span className="text-sm text-slate-600 font-medium">Delivered At</span>
            <span className="font-medium text-slate-700 text-xs flex items-center gap-1">
              {driver.delivered_at ? (
                <>
                  <CheckCircle className="w-3 h-3 text-emerald-500" />
                  {formatDate(driver.delivered_at)}
                </>
              ) : (
                <>
                  <Clock className="w-3 h-3 text-amber-500" />
                  'Not delivered yet'
                </>
              )}
            </span>
          </div>
          
          {driver.status === 'delivered' && driver.delivered_at && (
            <div className="mt-2 p-3 bg-emerald-50/80 rounded-lg border border-emerald-200">
              <div className="flex items-center justify-center gap-2">
                <CheckCircle className="w-4 h-4 text-emerald-600" />
                <span className="text-sm font-semibold text-emerald-800">
                  Order delivered successfully!
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// --- OrderItemsCard ---
interface OrderItemsCardProps {
  order: Order;
  onGenerateInvoice: () => void;
}

const OrderItemsCard = ({
  order,
  onGenerateInvoice,
}: OrderItemsCardProps) => {
  const isDelivered = order.status === 'delivered';
  return (
    <div className="h-full flex flex-col text-white">
      <div className="flex items-center justify-between mb-3 sm:mb-4 border-b border-slate-700 pb-2 sm:pb-3">
        <h3 className="font-bold text-white text-lg sm:text-xl flex items-center gap-2 truncate">
          <List className="w-5 h-5 sm:w-6 sm:h-6 text-emerald-400" />
          <span className="truncate">Items</span>
        </h3>
        <span className="text-base sm:text-lg font-extrabold bg-linear-to-r from-emerald-400 to-amber-300 text-transparent bg-clip-text whitespace-nowrap">
          {order.total_items} Items
        </span>
      </div>

      {/* Scrollable Items List */}
      <div className="flex-1 max-h-[40vh] sm:max-h-[35vh] lg:max-h-[50vh] overflow-y-auto space-y-2 sm:space-y-3 pr-1 sm:pr-2 mb-3 sm:mb-4">
        {order.order_items.map((item: any) => (
          <div
            key={item.id}
            className="flex items-center justify-between p-2 sm:p-3 border border-slate-700 rounded-lg sm:rounded-xl bg-slate-800"
          >
            <div className="flex items-center gap-2 sm:gap-3 flex-1 min-w-0">
              <div className="bg-emerald-700/50 p-1.5 sm:p-2 rounded-md sm:rounded-lg border border-emerald-700 shrink-0">
                <FiBox className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-300" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-white text-sm truncate">
                  {item.product_details.name}
                </p>
                <p className="text-xs text-slate-400 mt-0.5 truncate">
                  Qty: <span className="font-medium text-slate-300">{item.quantity}</span> × {formatCurrency(item.unit_price)}
                </p>
              </div>
            </div>
            <div className="text-right shrink-0 font-bold text-white text-sm sm:text-base ml-2">
              {formatCurrency(item.total_price)}
            </div>
          </div>
        ))}
      </div>

      {/* Order Summary & Actions */}
      <div className="mt-auto pt-3 sm:pt-4 border-t border-slate-700">

        {/* Financial Summary */}
        <div className="space-y-1.5 sm:space-y-2 mb-3 sm:mb-4">
          <div className="flex justify-between py-1">
            <span className="text-slate-400 text-sm">Subtotal</span>
            <span className="font-medium text-slate-200 text-sm">{formatCurrency(order.total_amount)}</span>
          </div>
          <div className="flex justify-between py-1">
            <span className="text-slate-400 text-sm">Shipping & Tax</span>
            <span className="font-medium text-blue-300 text-sm">FREE</span>
          </div>
          <div className="flex justify-between py-2 sm:py-3 border-t border-slate-600 font-extrabold text-lg sm:text-xl">
            <span className="text-white">GRAND TOTAL</span>
            <span className="text-emerald-400">
              {formatCurrency(order.total_amount)}
            </span>
          </div>
        </div>

        {/* Print Invoice Button Section */}
        <div className="mt-4 sm:mt-6 pt-3 sm:pt-4 border-t border-slate-700">
          <div className="flex flex-col items-center justify-center text-center space-y-3">
            <div className={`w-12 h-12 sm:w-14 sm:h-14 rounded-full border-2 flex items-center justify-center mb-1 transition-colors duration-300
          ${isDelivered ? 'bg-emerald-900/50 border-emerald-700 text-emerald-400' : 'bg-slate-800 border-slate-600 text-slate-500'}`}>
              <Printer className="w-6 h-6 sm:w-7 sm:h-7" />
            </div>
            <h4 className={`font-bold text-base sm:text-lg ${isDelivered ? 'text-white' : 'text-slate-500'}`}>
              Download Order Invoice
            </h4>
            <p className="text-slate-400 text-xs sm:text-sm px-2">
              {isDelivered
                ? "Generate and print a detailed invoice for this order"
                : "Invoice available only after delivery"}
            </p>
            <button
              onClick={onGenerateInvoice}
              disabled={!isDelivered}
              className={`w-full sm:w-auto px-6 sm:px-8 py-3 font-semibold rounded-xl shadow-lg flex items-center justify-center gap-2 sm:gap-3 text-sm sm:text-base mt-2 transition-all duration-300
            ${isDelivered
                  ? 'bg-linear-to-r from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 text-white transform hover:-translate-y-0.5 hover:shadow-xl cursor-pointer'
                  : 'bg-slate-700 text-slate-400 cursor-not-allowed opacity-50'
                }`}
            >
              <Printer className="w-4 h-4 sm:w-5 sm:h-5" />
              Print Invoice
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// --- NEW INVOICE MODAL COMPONENT ---
interface InvoiceModalProps {
  order: Order;
  onClose: () => void;
}

const InvoiceModal = ({ order, onClose }: InvoiceModalProps) => {
  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 print:p-0 print:bg-white print:static">
      {/* Hide close button during print */}
      <button
        onClick={onClose}
        className="absolute top-4 right-4 text-white hover:text-emerald-400 print:hidden"
      >
        <CloseIcon className="w-8 h-8" />
      </button>

      {/* Invoice Container - White Paper */}
      <div className="bg-white text-slate-900 w-full max-w-3xl min-h-[80vh] rounded-lg shadow-2xl overflow-hidden flex flex-col print:shadow-none print:w-full print:h-full print:rounded-none">

        {/* Style tag to enforce print rules - CORRECTED FOR SINGLE PAGE */}
        <style dangerouslySetInnerHTML={{
          __html: `
            @media print {
              /* Hide every element on the page by default */
              body * {
                visibility: hidden;
              }
              
              /* Stop the background page from taking up scroll space (prevents blank pages) */
              html, body {
                height: 100vh; 
                overflow: hidden !important; 
              }

              /* Target the specific invoice content wrapper by ID to show it */
              #invoice-printable-content, #invoice-printable-content * {
                visibility: visible;
              }

              /* Position the invoice at the very top-left of the paper */
              #invoice-printable-content {
                position: fixed; /* Fixed is critical here */
                left: 0;
                top: 0;
                width: 100%;
                height: 100%;
                margin: 0;
                padding: 40px; /* Add some padding for the paper edge */
                background: white;
                z-index: 9999;
              }
            }
          `}}
        />

        {/* The Printable Area - Added ID for the CSS target */}
        <div id="invoice-printable-content" className="invoice-content p-8 sm:p-12 flex-1">
          {/* Header */}
          <div className="flex justify-between items-start border-b-2 border-slate-800 pb-8 mb-8">
            <div>
              <h1 className="text-3xl font-extrabold text-slate-900 uppercase tracking-widest">Invoice</h1>
              <p className="text-slate-500 mt-2 font-medium">Original Receipt</p>
            </div>
            <div className="text-right">
              <h2 className="text-xl font-bold text-emerald-700">RKS Infotech</h2>
              <p className="text-sm text-slate-600 mt-1">123 Business Street</p>
              <p className="text-sm text-slate-600">City, State, 12345</p>
              <p className="text-sm text-slate-600">support@yourcompany.com</p>
            </div>
          </div>

          {/* Info Rows */}
          <div className="flex flex-col sm:flex-row justify-between mb-10 gap-8">
            <div className="flex-1">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Bill To</h3>
              <p className="text-lg font-bold text-slate-900">{order.user_info.full_name}</p>
              <p className="text-slate-600 text-sm mt-1">{order.user_info.email}</p>
              <p className="text-slate-600 text-sm">{order.user_info.phone}</p>
              <div className="mt-2 text-sm text-slate-700 font-medium max-w-xs">
                {order.shipping_address.full_address}
              </div>
            </div>
            <div className="flex-1 sm:text-right">
              <div className="space-y-2">
                <div>
                  <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Invoice No.</h3>
                  <p className="font-mono font-bold text-slate-900">{order.order_number}</p>
                </div>
                <div>
                  <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Date</h3>
                  <p className="font-medium text-slate-900">{formatDate(order.created_at)}</p>
                </div>
                <div>
                  <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Payment Method</h3>
                  <p className="font-medium text-slate-900 capitalize">{order.payment_method?.replace(/_/g, " ") || "Not specified"}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Table */}
          <div className="mb-8">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b-2 border-slate-200">
                  <th className="py-3 text-xs font-bold text-slate-500 uppercase tracking-wider">Item Description</th>
                  <th className="py-3 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">Qty</th>
                  <th className="py-3 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">Unit Price</th>
                  <th className="py-3 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {order.order_items.map((item: any) => (
                  <tr key={item.id}>
                    <td className="py-4">
                      <p className="font-bold text-slate-800">{item.product_details.name}</p>
                      <p className="text-xs text-slate-500">{item.product_details.sku}</p>
                    </td>
                    <td className="py-4 text-right font-medium text-slate-700">{item.quantity}</td>
                    <td className="py-4 text-right font-medium text-slate-700">{formatCurrency(item.unit_price)}</td>
                    <td className="py-4 text-right font-bold text-slate-900">{formatCurrency(item.total_price)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Totals */}
          <div className="flex justify-end border-t border-slate-200 pt-6">
            <div className="w-full sm:w-1/2 space-y-3">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span className="font-medium">{formatCurrency(order.total_amount)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Shipping</span>
                <span className="font-medium text-emerald-600">Free</span>
              </div>
              <div className="flex justify-between text-xl font-extrabold text-slate-900 border-t-2 border-slate-800 pt-3">
                <span>Total</span>
                <span>{formatCurrency(order.total_amount)}</span>
              </div>
            </div>
          </div>

          {/* Footer (Print Only) */}
          <div className="mt-auto pt-12 text-center text-xs text-slate-400 print:block hidden">
            <p>Thank you for your business!</p>
            <p>If you have any questions about this invoice, please contact support.</p>
          </div>
        </div>

        {/* Modal Actions (Hidden when printing) */}
        <div className="bg-slate-50 p-4 border-t border-slate-200 flex justify-end gap-3 print:hidden">
          <button
            onClick={onClose}
            className="px-4 py-2 text-slate-600 font-medium hover:text-slate-900 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handlePrint}
            className="bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-2 rounded-lg font-bold flex items-center gap-2 shadow-sm transition-colors"
          >
            <Printer className="w-4 h-4" />
            Print
          </button>
        </div>
      </div>
    </div>
  );
};

export default OrderDetailsPanel;