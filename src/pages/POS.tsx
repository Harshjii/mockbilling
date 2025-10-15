import { useState, useEffect } from 'react';
import { Layout } from '@/components/Layout';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { OrderItem, Order, Mocktail } from '@/types';
import { saveOrder, generateOrderId, saveMocktail, getMocktails, deleteMocktail, subscribeToMocktails } from '@/utils/storage';
import { toast } from 'sonner';
import { Trash2, Plus, Printer, Edit, Settings } from 'lucide-react';

const POS = () => {
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [items, setItems] = useState<OrderItem[]>([]);
  const [selectedMocktail, setSelectedMocktail] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [discount, setDiscount] = useState(0);
  const [amountPaid, setAmountPaid] = useState(0);
  const [paymentMode, setPaymentMode] = useState<Order['paymentMode']>('Cash');
  const [staff, setStaff] = useState('');
  const [mocktails, setMocktails] = useState<Mocktail[]>([]);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isManageDialogOpen, setIsManageDialogOpen] = useState(false);
  const [editingMocktail, setEditingMocktail] = useState<Mocktail | null>(null);
  const [newMocktailName, setNewMocktailName] = useState('');
  const [newMocktailPrice, setNewMocktailPrice] = useState('');
  const [newMocktailCategory, setNewMocktailCategory] = useState('');

  const TAX_RATE = 0.05; // 5%

  // Load mocktails from Firestore on mount
  useEffect(() => {
    const loadMocktails = async () => {
      try {
        const firestoreMocktails = await getMocktails();
        setMocktails(firestoreMocktails);
      } catch (error) {
        console.error('Error loading mocktails:', error);
        // Fallback to localStorage
        const savedMocktails = localStorage.getItem('customMocktails');
        if (savedMocktails) {
          const parsed = JSON.parse(savedMocktails);
          setMocktails(parsed);
        }
      }
    };

    loadMocktails();

    // Subscribe to real-time updates
    const unsubscribe = subscribeToMocktails((firestoreMocktails) => {
      setMocktails(firestoreMocktails);
    });

    return () => unsubscribe();
  }, []);

  const subtotal = items.reduce((sum, item) => sum + item.subtotal, 0);
  const taxAmount = subtotal * TAX_RATE;
  const totalAmount = subtotal + taxAmount - discount;
  const changeDue = amountPaid - totalAmount;

  const addNewMocktail = async () => {
    if (!newMocktailName.trim() || !newMocktailPrice || !newMocktailCategory.trim()) {
      toast.error('Please fill all fields');
      return;
    }

    const price = parseFloat(newMocktailPrice);
    if (isNaN(price) || price <= 0) {
      toast.error('Please enter a valid price');
      return;
    }

    const newMocktail: Mocktail = {
      id: `custom-${Date.now()}`,
      name: newMocktailName.trim(),
      price,
      category: newMocktailCategory.trim(),
    };

    try {
      await saveMocktail(newMocktail);
      setNewMocktailName('');
      setNewMocktailPrice('');
      setNewMocktailCategory('');
      setIsAddDialogOpen(false);
      toast.success('Mocktail added successfully');
    } catch (error) {
      console.error('Error saving mocktail:', error);
      toast.error('Failed to save mocktail');
    }
  };

  const editMocktail = (mocktail: Mocktail) => {
    setEditingMocktail(mocktail);
    setNewMocktailName(mocktail.name);
    setNewMocktailPrice(mocktail.price.toString());
    setNewMocktailCategory(mocktail.category);
    setIsManageDialogOpen(true);
  };

  const saveEditedMocktail = async () => {
    if (!editingMocktail || !newMocktailName.trim() || !newMocktailPrice || !newMocktailCategory.trim()) {
      toast.error('Please fill all fields');
      return;
    }

    const price = parseFloat(newMocktailPrice);
    if (isNaN(price) || price <= 0) {
      toast.error('Please enter a valid price');
      return;
    }

    const updatedMocktail: Mocktail = {
      ...editingMocktail,
      name: newMocktailName.trim(),
      price,
      category: newMocktailCategory.trim(),
    };

    try {
      await saveMocktail(updatedMocktail);
      setEditingMocktail(null);
      setNewMocktailName('');
      setNewMocktailPrice('');
      setNewMocktailCategory('');
      setIsManageDialogOpen(false);
      toast.success('Mocktail updated successfully');
    } catch (error) {
      console.error('Error updating mocktail:', error);
      toast.error('Failed to update mocktail');
    }
  };

  const handleDeleteMocktail = async (id: string) => {
    try {
      await deleteMocktail(id);
      toast.success('Mocktail deleted successfully');
    } catch (error) {
      console.error('Error deleting mocktail:', error);
      toast.error('Failed to delete mocktail');
    }
  };

  const openManageDialog = () => {
    setEditingMocktail(null);
    setNewMocktailName('');
    setNewMocktailPrice('');
    setNewMocktailCategory('');
    setIsManageDialogOpen(true);
  };

  const addItem = () => {
    if (!selectedMocktail) {
      toast.error('Please select a mocktail');
      return;
    }

    const mocktail = mocktails.find(m => m.id === selectedMocktail);
    if (!mocktail) return;

    const newItem: OrderItem = {
      mocktailId: mocktail.id,
      name: mocktail.name,
      quantity,
      unitPrice: mocktail.price,
      subtotal: mocktail.price * quantity,
    };

    setItems([...items, newItem]);
    setSelectedMocktail('');
    setQuantity(1);
    toast.success('Item added');
  };

  const removeItem = (index: number) => {
    setItems(items.filter((_, i) => i !== index));
    toast.success('Item removed');
  };

  const saveCurrentOrder = async () => {
    if (!customerName.trim()) {
      toast.error('Customer name is required');
      return;
    }
    if (items.length === 0) {
      toast.error('Add at least one item');
      return;
    }
    if (!staff.trim()) {
      toast.error('Staff name is required');
      return;
    }

    const order: Order = {
      orderId: generateOrderId(),
      customerName,
      phone: phone || undefined,
      items,
      subtotal,
      tax: taxAmount,
      discount,
      totalAmount,
      amountPaid,
      paymentMode,
      staff,
      timestamp: new Date().toISOString(),
    };

    try {
      await saveOrder(order);
      toast.success('Order saved successfully!');
    } catch (error) {
      toast.error('Failed to save order');
      return;
    }

    // Reset form
    setCustomerName('');
    setPhone('');
    setItems([]);
    setDiscount(0);
    setAmountPaid(0);
    setStaff('');
  };

  return (
    <Layout>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 md:gap-6">
        {/* Left: Customer & Items */}
        <Card className="lg:col-span-2 p-4 md:p-6 space-y-6">
          <div>
            <h2 className="text-2xl font-bold mb-4">New Order</h2>
            
            {/* Customer Info */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
              <div>
                <Label htmlFor="customerName">Customer Name *</Label>
                <Input
                  id="customerName"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Enter customer name"
                />
              </div>
              <div>
                <Label htmlFor="phone">Phone (Optional)</Label>
                <Input
                  id="phone"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Enter phone number"
                />
              </div>
            </div>

            {/* Add Item */}
            <div className="flex flex-col sm:flex-row gap-2 mb-6">
              <div className="flex-1">
                <Label>Select Mocktail</Label>
                <Select value={selectedMocktail} onValueChange={setSelectedMocktail}>
                  <SelectTrigger>
                    <SelectValue placeholder="Choose mocktail" />
                  </SelectTrigger>
                  <SelectContent>
                    {mocktails.map((m) => (
                      <SelectItem key={m.id} value={m.id}>
                        {m.name} - ₹{m.price}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="w-full sm:w-24">
                <Label>Qty</Label>
                <Input
                  type="number"
                  min="1"
                  value={quantity}
                  onChange={(e) => setQuantity(parseInt(e.target.value) || 1)}
                />
              </div>
              <div className="flex items-end gap-2">
                <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
                  <DialogTrigger asChild>
                    <Button variant="outline" size="sm">
                      + New
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Add New Mocktail</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4">
                      <div>
                        <Label htmlFor="mocktailName">Name</Label>
                        <Input
                          id="mocktailName"
                          value={newMocktailName}
                          onChange={(e) => setNewMocktailName(e.target.value)}
                          placeholder="Enter mocktail name"
                        />
                      </div>
                      <div>
                        <Label htmlFor="mocktailPrice">Price (₹)</Label>
                        <Input
                          id="mocktailPrice"
                          type="number"
                          min="0"
                          step="0.01"
                          value={newMocktailPrice}
                          onChange={(e) => setNewMocktailPrice(e.target.value)}
                          placeholder="Enter price"
                        />
                      </div>
                      <div>
                        <Label htmlFor="mocktailCategory">Category</Label>
                        <Input
                          id="mocktailCategory"
                          value={newMocktailCategory}
                          onChange={(e) => setNewMocktailCategory(e.target.value)}
                          placeholder="e.g., Classic, Signature, Fruity"
                        />
                      </div>
                      <div className="flex gap-2 justify-end">
                        <Button variant="outline" onClick={() => setIsAddDialogOpen(false)}>
                          Cancel
                        </Button>
                        <Button onClick={addNewMocktail}>
                          Add Mocktail
                        </Button>
                      </div>
                    </div>
                  </DialogContent>
                </Dialog>
                <Dialog open={isManageDialogOpen} onOpenChange={setIsManageDialogOpen}>
                  <DialogTrigger asChild>
                    <Button variant="outline" size="sm" onClick={openManageDialog}>
                      <Settings className="w-4 h-4" />
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-2xl">
                    <DialogHeader>
                      <DialogTitle>Manage Mocktails</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4">
                      <div className="max-h-96 overflow-y-auto">
                        <div className="space-y-2">
                          {mocktails.map((mocktail) => (
                            <div key={mocktail.id} className="flex items-center justify-between p-3 border rounded-lg">
                              <div className="flex-1">
                                <p className="font-medium">{mocktail.name}</p>
                                <p className="text-sm text-muted-foreground">
                                  ₹{mocktail.price} • {mocktail.category}
                                </p>
                              </div>
                              <div className="flex gap-2">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => editMocktail(mocktail)}
                                >
                                  <Edit className="w-4 h-4" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleDeleteMocktail(mocktail.id)}
                                  className="text-destructive hover:text-destructive"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </Button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                      {editingMocktail && (
                        <div className="border-t pt-4 space-y-4">
                          <h4 className="font-medium">Edit Mocktail</h4>
                          <div>
                            <Label htmlFor="editName">Name</Label>
                            <Input
                              id="editName"
                              value={newMocktailName}
                              onChange={(e) => setNewMocktailName(e.target.value)}
                              placeholder="Enter mocktail name"
                            />
                          </div>
                          <div>
                            <Label htmlFor="editPrice">Price (₹)</Label>
                            <Input
                              id="editPrice"
                              type="number"
                              min="0"
                              step="0.01"
                              value={newMocktailPrice}
                              onChange={(e) => setNewMocktailPrice(e.target.value)}
                              placeholder="Enter price"
                            />
                          </div>
                          <div>
                            <Label htmlFor="editCategory">Category</Label>
                            <Input
                              id="editCategory"
                              value={newMocktailCategory}
                              onChange={(e) => setNewMocktailCategory(e.target.value)}
                              placeholder="e.g., Classic, Signature, Fruity"
                            />
                          </div>
                          <div className="flex gap-2 justify-end">
                            <Button variant="outline" onClick={() => setEditingMocktail(null)}>
                              Cancel
                            </Button>
                            <Button onClick={saveEditedMocktail}>
                              Save Changes
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                  </DialogContent>
                </Dialog>
                <Button onClick={addItem} className="gap-2">
                  <Plus className="w-4 h-4" />
                  Add
                </Button>
              </div>
            </div>

            {/* Items List */}
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <Label>Order Items</Label>
                {items.length > 0 && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setItems([]);
                      toast.success('All items removed');
                    }}
                    className="text-destructive hover:text-destructive"
                  >
                    Clear All
                  </Button>
                )}
              </div>
              {items.length === 0 ? (
                <p className="text-muted-foreground text-sm">No items added yet</p>
              ) : (
                <div className="border rounded-lg divide-y">
                  {items.map((item, index) => (
                    <div key={index} className="p-3 flex justify-between items-center">
                      <div className="flex-1">
                        <p className="font-medium">{item.name}</p>
                        <p className="text-sm text-muted-foreground">
                          {item.quantity} × ₹{item.unitPrice}
                        </p>
                      </div>
                      <div className="flex items-center gap-4">
                        <p className="font-semibold">₹{item.subtotal}</p>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => removeItem(index)}
                        >
                          <Trash2 className="w-4 h-4 text-destructive" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </Card>

        {/* Right: Payment & Summary */}
        <Card className="p-4 md:p-6 space-y-6 h-fit sticky top-24">
          <h3 className="text-xl font-bold">Payment</h3>
          
          {/* Summary */}
          <div className="space-y-2 pb-4 border-b">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Subtotal</span>
              <span>₹{subtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Tax (5%)</span>
              <span>₹{taxAmount.toFixed(2)}</span>
            </div>
            <div className="flex justify-between items-center">
              <Label htmlFor="discount" className="text-sm text-muted-foreground">Discount</Label>
              <Input
                id="discount"
                type="number"
                min="0"
                value={discount}
                onChange={(e) => setDiscount(parseFloat(e.target.value) || 0)}
                className="w-24 text-right"
              />
            </div>
            <div className="flex justify-between text-lg font-bold pt-2">
              <span>Total</span>
              <span>₹{totalAmount.toFixed(2)}</span>
            </div>
          </div>

          {/* Payment Details */}
          <div className="space-y-4">
            <div>
              <Label htmlFor="paymentMode">Payment Mode</Label>
              <Select value={paymentMode} onValueChange={(v: Order['paymentMode']) => setPaymentMode(v)}>
                <SelectTrigger id="paymentMode">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Cash">Cash</SelectItem>
                  <SelectItem value="Card">Card</SelectItem>
                  <SelectItem value="UPI">UPI</SelectItem>
                  <SelectItem value="Wallet">Wallet</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="amountPaid">Amount Paid</Label>
              <Input
                id="amountPaid"
                type="number"
                min="0"
                value={amountPaid}
                onChange={(e) => setAmountPaid(parseFloat(e.target.value) || 0)}
              />
            </div>

            {amountPaid > 0 && (
              <div className="flex justify-between items-center p-3 bg-muted rounded-lg">
                <span className="font-medium text-sm md:text-base">Change Due</span>
                <span className={`text-base md:text-lg font-bold ${changeDue < 0 ? 'text-destructive' : 'text-primary'}`}>
                  ₹{changeDue.toFixed(2)}
                </span>
              </div>
            )}

            <div>
              <Label htmlFor="staff">Staff Name *</Label>
              <Input
                id="staff"
                value={staff}
                onChange={(e) => setStaff(e.target.value)}
                placeholder="Your name"
              />
            </div>
          </div>

          <Button onClick={saveCurrentOrder} className="w-full gap-2" size="lg">
            <Printer className="w-4 h-4" />
            <span className="hidden sm:inline">Save Order</span>
            <span className="sm:hidden">Save</span>
          </Button>
        </Card>
      </div>
    </Layout>
  );
};

export default POS;
