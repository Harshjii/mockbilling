import { useState, useMemo, useEffect } from 'react';
import { Layout } from '@/components/Layout';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { getOrders } from '@/utils/storage';
import { Order } from '@/types';
import { Download, Search } from 'lucide-react';
import { toast } from 'sonner';

const Dashboard = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [paymentFilter, setPaymentFilter] = useState('');
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadOrders = async () => {
      try {
        const fetchedOrders = await getOrders();
        setOrders(fetchedOrders);
      } catch (error) {
        console.error('Error loading orders:', error);
        setOrders([]);
      } finally {
        setLoading(false);
      }
    };

    loadOrders();
  }, []);

  const filteredOrders = useMemo(() => {
    if (loading) return [];
    return orders.filter((order) => {
      const matchesSearch =
        order.customerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        order.orderId.toLowerCase().includes(searchTerm.toLowerCase());

      const orderDate = new Date(order.timestamp);
      const matchesStartDate = !startDate || orderDate >= new Date(startDate);
      const matchesEndDate = !endDate || orderDate <= new Date(endDate);
      const matchesPayment = !paymentFilter || order.paymentMode === paymentFilter;

      return matchesSearch && matchesStartDate && matchesEndDate && matchesPayment;
    });
  }, [orders, searchTerm, startDate, endDate, paymentFilter, loading]);

  const stats = useMemo(() => {
    if (loading) {
      return {
        todayRevenue: 0,
        weekRevenue: 0,
        monthRevenue: 0,
        totalOrders: 0,
        avgOrderValue: 0,
      };
    }

    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
    const monthAgo = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000);

    const todayRevenue = orders
      .filter(o => new Date(o.timestamp) >= today)
      .reduce((sum, o) => sum + o.totalAmount, 0);

    const weekRevenue = orders
      .filter(o => new Date(o.timestamp) >= weekAgo)
      .reduce((sum, o) => sum + o.totalAmount, 0);

    const monthRevenue = orders
      .filter(o => new Date(o.timestamp) >= monthAgo)
      .reduce((sum, o) => sum + o.totalAmount, 0);

    const totalRevenue = orders.reduce((sum, o) => sum + o.totalAmount, 0);
    const avgOrderValue = orders.length > 0 ? totalRevenue / orders.length : 0;

    return {
      todayRevenue,
      weekRevenue,
      monthRevenue,
      totalOrders: orders.length,
      avgOrderValue,
    };
  }, [orders, loading]);

  const exportCSV = () => {
    if (filteredOrders.length === 0) {
      toast.error('No orders to export');
      return;
    }

    const headers = ['Order ID', 'Customer', 'Phone', 'Items', 'Total', 'Payment Mode', 'Staff', 'Date'];
    const rows = filteredOrders.map(order => [
      order.orderId,
      order.customerName,
      order.phone || '',
      order.items.map(i => `${i.name} x${i.quantity}`).join('; '),
      order.totalAmount.toFixed(2),
      order.paymentMode,
      order.staff,
      new Date(order.timestamp).toLocaleString(),
    ]);

    const csv = [headers, ...rows].map(row => row.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `orders-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    toast.success('CSV exported successfully');
  };

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
            <p className="text-muted-foreground">Loading dashboard...</p>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-6">
        <h2 className="text-3xl font-bold">Revenue Dashboard</h2>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <Card className="p-4">
            <p className="text-sm text-muted-foreground">Today's Revenue</p>
            <p className="text-2xl font-bold text-primary">₹{stats.todayRevenue.toFixed(2)}</p>
          </Card>
          <Card className="p-4">
            <p className="text-sm text-muted-foreground">This Week</p>
            <p className="text-2xl font-bold text-primary">₹{stats.weekRevenue.toFixed(2)}</p>
          </Card>
          <Card className="p-4">
            <p className="text-sm text-muted-foreground">This Month</p>
            <p className="text-2xl font-bold text-primary">₹{stats.monthRevenue.toFixed(2)}</p>
          </Card>
          <Card className="p-4">
            <p className="text-sm text-muted-foreground">Total Orders</p>
            <p className="text-2xl font-bold text-primary">{stats.totalOrders}</p>
          </Card>
          <Card className="p-4">
            <p className="text-sm text-muted-foreground">Avg Order Value</p>
            <p className="text-2xl font-bold text-primary">₹{stats.avgOrderValue.toFixed(2)}</p>
          </Card>
        </div>

        {/* Filters */}
        <Card className="p-4 md:p-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
            <div>
              <Label htmlFor="search">Search</Label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  id="search"
                  className="pl-9"
                  placeholder="Customer or Order ID"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
            </div>
            <div>
              <Label htmlFor="startDate">Start Date</Label>
              <Input
                id="startDate"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="endDate">End Date</Label>
              <Input
                id="endDate"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="payment">Payment Mode</Label>
              <select
                id="payment"
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                value={paymentFilter}
                onChange={(e) => setPaymentFilter(e.target.value)}
              >
                <option value="">All</option>
                <option value="Cash">Cash</option>
                <option value="Card">Card</option>
                <option value="UPI">UPI</option>
                <option value="Wallet">Wallet</option>
              </select>
            </div>
          </div>
          <Button onClick={exportCSV} className="gap-2">
            <Download className="w-4 h-4" />
            Export CSV
          </Button>
        </Card>

        {/* Customer Revenue Analysis */}
        <Card className="p-4 md:p-6">
          <h3 className="text-lg md:text-xl font-bold mb-4">Customer Revenue Analysis</h3>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px]">
              <thead>
                <tr className="border-b">
                  <th className="text-left p-2">Customer</th>
                  <th className="text-left p-2">Phone</th>
                  <th className="text-left p-2">Total Orders</th>
                  <th className="text-left p-2">Total Revenue</th>
                  <th className="text-left p-2">Avg Order Value</th>
                  <th className="text-left p-2">Last Order</th>
                </tr>
              </thead>
              <tbody>
                {(() => {
                  // Group orders by customer
                  const customerStats = orders.reduce((acc, order) => {
                    const key = `${order.customerName}|${order.phone || ''}`;
                    if (!acc[key]) {
                      acc[key] = {
                        customerName: order.customerName,
                        phone: order.phone || '',
                        totalOrders: 0,
                        totalRevenue: 0,
                        lastOrder: order.timestamp,
                        orders: []
                      };
                    }
                    acc[key].totalOrders += 1;
                    acc[key].totalRevenue += order.totalAmount;
                    acc[key].orders.push(order);
                    if (new Date(order.timestamp) > new Date(acc[key].lastOrder)) {
                      acc[key].lastOrder = order.timestamp;
                    }
                    return acc;
                  }, {} as Record<string, any>);

                  const customerList = Object.values(customerStats)
                    .map((customer: any) => ({
                      ...customer,
                      avgOrderValue: customer.totalRevenue / customer.totalOrders
                    }))
                    .sort((a: any, b: any) => b.totalRevenue - a.totalRevenue);

                  return customerList.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="text-center p-8 text-muted-foreground">
                        No customer data available
                      </td>
                    </tr>
                  ) : (
                    customerList.map((customer: any, index: number) => (
                      <tr key={index} className="border-b hover:bg-muted/50">
                        <td className="p-2 font-medium">{customer.customerName}</td>
                        <td className="p-2 text-sm">{customer.phone || '-'}</td>
                        <td className="p-2 text-center">{customer.totalOrders}</td>
                        <td className="p-2 font-semibold text-green-600">₹{customer.totalRevenue.toFixed(2)}</td>
                        <td className="p-2">₹{customer.avgOrderValue.toFixed(2)}</td>
                        <td className="p-2 text-sm text-muted-foreground">
                          {new Date(customer.lastOrder).toLocaleDateString()}
                        </td>
                      </tr>
                    ))
                  );
                })()}
              </tbody>
            </table>
          </div>
        </Card>

        {/* Orders Table */}
        <Card className="p-4 md:p-6">
          <h3 className="text-lg md:text-xl font-bold mb-4">Recent Orders ({filteredOrders.length})</h3>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[800px]">
              <thead>
                <tr className="border-b">
                  <th className="text-left p-2">Order ID</th>
                  <th className="text-left p-2">Customer</th>
                  <th className="text-left p-2">Items</th>
                  <th className="text-left p-2">Total</th>
                  <th className="text-left p-2">Payment</th>
                  <th className="text-left p-2">Staff</th>
                  <th className="text-left p-2">Date</th>
                </tr>
              </thead>
              <tbody>
                {filteredOrders.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="text-center p-8 text-muted-foreground">
                      No orders found
                    </td>
                  </tr>
                ) : (
                  filteredOrders.map((order) => (
                    <tr key={order.orderId} className="border-b hover:bg-muted/50">
                      <td className="p-2 font-mono text-sm">{order.orderId}</td>
                      <td className="p-2">
                        <div>
                          <p className="font-medium">{order.customerName}</p>
                          {order.phone && <p className="text-xs text-muted-foreground">{order.phone}</p>}
                        </div>
                      </td>
                      <td className="p-2 text-sm">
                        {order.items.map((item, i) => (
                          <div key={i}>{item.name} ×{item.quantity}</div>
                        ))}
                      </td>
                      <td className="p-2 font-semibold">₹{order.totalAmount.toFixed(2)}</td>
                      <td className="p-2">
                        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs bg-primary/10 text-primary">
                          {order.paymentMode}
                        </span>
                      </td>
                      <td className="p-2 text-sm">{order.staff}</td>
                      <td className="p-2 text-sm text-muted-foreground">
                        {new Date(order.timestamp).toLocaleString()}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </Layout>
  );
};

export default Dashboard;
