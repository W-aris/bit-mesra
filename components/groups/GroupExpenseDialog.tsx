'use client';
import React, { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { DollarSign, Users, Calculator } from "lucide-react";

interface GroupMember {
  user_id: string;
  user_name: string;
  user_email: string;
}

interface GroupExpenseDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onCreateExpense: (expenseData: any) => Promise<void>;
  groupMembers: GroupMember[];
  currentUserId: string;
}

interface SplitMember {
  user_id: string;
  user_name: string;
  amount: number;
  selected: boolean;
}

export default function GroupExpenseDialog({ 
  isOpen, 
  onClose, 
  onCreateExpense, 
  groupMembers, 
  currentUserId 
}: GroupExpenseDialogProps) {
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("");
  const [subcategory, setSubcategory] = useState("");
  const [splitType, setSplitType] = useState("equal");
  const [splits, setSplits] = useState<SplitMember[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Initialize splits when dialog opens
  React.useEffect(() => {
    if (isOpen && groupMembers.length > 0) {
      const initialSplits = groupMembers.map(member => ({
        user_id: member.user_id,
        user_name: member.user_name,
        amount: 0,
        selected: true
      }));
      setSplits(initialSplits);
    }
  }, [isOpen, groupMembers]);

  // Calculate equal split amounts
  React.useEffect(() => {
    if (splitType === "equal" && amount && splits.length > 0) {
      const totalAmount = parseFloat(amount);
      const selectedMembers = splits.filter(split => split.selected);
      
      if (selectedMembers.length > 0) {
        const splitAmount = totalAmount / selectedMembers.length;
        setSplits(prevSplits => 
          prevSplits.map(split => ({
            ...split,
            amount: split.selected ? splitAmount : 0
          }))
        );
      }
    }
  }, [amount, splitType, splits.map(s => s.selected).join(',')]);

  const handleMemberToggle = (userId: string, checked: boolean) => {
    setSplits(prevSplits =>
      prevSplits.map(split =>
        split.user_id === userId ? { ...split, selected: checked } : split
      )
    );
  };

  const handleAmountChange = (userId: string, newAmount: string) => {
    const numAmount = parseFloat(newAmount) || 0;
    setSplits(prevSplits =>
      prevSplits.map(split =>
        split.user_id === userId ? { ...split, amount: numAmount } : split
      )
    );
  };

  const getTotalSplitAmount = () => {
    return splits.reduce((total, split) => total + (split.selected ? split.amount : 0), 0);
  };

  const getSelectedCount = () => {
    return splits.filter(split => split.selected).length;
  };

  const handleSubmit = async () => {
    if (!description.trim() || !amount || !category) return;
    
    const selectedSplits = splits.filter(split => split.selected);
    if (selectedSplits.length === 0) return;

    const totalAmount = parseFloat(amount);
    const totalSplitAmount = getTotalSplitAmount();

    if (Math.abs(totalAmount - totalSplitAmount) > 0.01) {
      alert("Split amounts must equal the total expense amount!");
      return;
    }

    setIsSubmitting(true);
    try {
      await onCreateExpense({
        description: description.trim(),
        amount: totalAmount,
        category,
        subcategory: subcategory || undefined,
        splits: selectedSplits.map(split => ({
          user_id: split.user_id,
          amount: split.amount
        }))
      });
      
      // Reset form
      setDescription("");
      setAmount("");
      setCategory("");
      setSubcategory("");
      setSplitType("equal");
      onClose();
    } catch (error) {
      console.error("Error creating expense:", error);
      alert("Failed to create expense. Please try again.");
    }
    setIsSubmitting(false);
  };

  const categories = [
    "food",
    "transport", 
    "entertainment",
    "shopping",
    "utilities",
    "travel",
    "healthcare",
    "education",
    "other"
  ];

  const subcategoriesByCategory: { [key: string]: string[] } = {
    food: ["coffee", "restaurant", "fast-food", "groceries", "snacks", "drinks", "other"],
    transport: ["gas", "ride-share", "public-transit", "parking", "taxi", "other"],
    entertainment: ["movies", "games", "concerts", "sports", "streaming", "other"],
    shopping: ["clothing", "electronics", "books", "gifts", "household", "other"],
    utilities: ["electricity", "water", "internet", "phone", "gas-bill", "other"],
    travel: ["flights", "hotels", "rental-car", "tours", "meals", "other"],
    healthcare: ["doctor", "pharmacy", "dental", "vision", "insurance", "other"],
    education: ["tuition", "books", "supplies", "courses", "other"],
    other: ["miscellaneous", "personal", "business", "other"]
  };

  const getSubcategories = () => {
    return subcategoriesByCategory[category] || [];
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <DollarSign className="h-5 w-5 text-green-500" />
            Split Group Expense
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-6 py-4">
          {/* Basic Details */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Input 
                id="description" 
                value={description} 
                onChange={(e) => setDescription(e.target.value)} 
                placeholder="What did you spend on?" 
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="amount">Total Amount</Label>
              <Input 
                id="amount" 
                type="number"
                step="0.01"
                value={amount} 
                onChange={(e) => setAmount(e.target.value)} 
                placeholder="0.00" 
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="category">Category</Label>
              <Select value={category} onValueChange={(value) => {
                setCategory(value);
                setSubcategory(""); // Reset subcategory when category changes
              }}>
                <SelectTrigger>
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((cat) => (
                    <SelectItem key={cat} value={cat}>
                      {cat.charAt(0).toUpperCase() + cat.slice(1)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="subcategory">Subcategory</Label>
              <Select 
                value={subcategory} 
                onValueChange={setSubcategory}
                disabled={!category}
              >
                <SelectTrigger>
                  <SelectValue placeholder={category ? "Select subcategory" : "Select category first"} />
                </SelectTrigger>
                <SelectContent>
                  {getSubcategories().map((subcat) => (
                    <SelectItem key={subcat} value={subcat}>
                      {subcat.charAt(0).toUpperCase() + subcat.slice(1).replace('-', ' ')}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4">
            <div className="space-y-2">
              <Label htmlFor="split-type">Split Type</Label>
              <Select value={splitType} onValueChange={setSplitType}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="equal">Equal Split</SelectItem>
                  <SelectItem value="custom">Custom Amounts</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Split Details */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <Label className="text-base font-medium">Split with ({getSelectedCount()} members)</Label>
              <div className="flex items-center gap-2">
                <Calculator className="w-4 h-4 text-slate-500" />
                <span className="text-sm text-slate-600">
                  Total: ${getTotalSplitAmount().toFixed(2)} / ${parseFloat(amount || "0").toFixed(2)}
                </span>
              </div>
            </div>
            
            <div className="space-y-3 max-h-60 overflow-y-auto">
              {splits.map((split) => (
                <div key={split.user_id} className="flex items-center gap-3 p-3 rounded-lg border">
                  <Checkbox
                    checked={split.selected}
                    onCheckedChange={(checked: boolean) => handleMemberToggle(split.user_id, !!checked)}
                  />
                  
                  <Avatar className="w-10 h-10">
                    <AvatarFallback className="bg-gradient-to-r from-blue-400 to-purple-400 text-white">
                      {split.user_name.split(' ').map(n => n[0]).join('')}
                    </AvatarFallback>
                  </Avatar>
                  
                  <div className="flex-1">
                    <p className="font-medium">{split.user_name}</p>
                    {split.user_id === currentUserId && (
                      <Badge variant="outline" className="text-xs">You</Badge>
                    )}
                  </div>
                  
                  {split.selected && (
                    <div className="w-24">
                      {splitType === "equal" ? (
                        <div className="text-right font-medium">
                          ${split.amount.toFixed(2)}
                        </div>
                      ) : (
                        <Input
                          type="number"
                          step="0.01"
                          value={split.amount}
                          onChange={(e) => handleAmountChange(split.user_id, e.target.value)}
                          className="text-right"
                          placeholder="0.00"
                        />
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
        
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button 
            onClick={handleSubmit} 
            disabled={
              isSubmitting || 
              !description.trim() || 
              !amount || 
              !category || 
              getSelectedCount() === 0 ||
              Math.abs(parseFloat(amount || "0") - getTotalSplitAmount()) > 0.01
            }
            className="bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600"
          >
            {isSubmitting ? "Creating..." : "Split Expense"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
