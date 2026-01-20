import React, { useState } from "react";
import { 
  Dialog, DialogContent, DialogHeader, 
  DialogTitle, DialogTrigger, DialogFooter 
} from "./ui/dialog";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { PlusCircle } from "lucide-react";
import { supabase } from "../supabaseClient";

export function TransactionDialog({ onTransactionAdded }) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  
  // Form state'leri
  const [amount, setAmount] = useState("");
  const [type, setType] = useState("income");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("Diğer");

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!amount) return alert("Lütfen miktar girin!");

    setLoading(true);
    const { error } = await supabase
      .from('transactions')
      .insert([
        { 
          amount: parseFloat(amount), 
          type: type, 
          description: description,
          category: category,
          created_at: new Date() 
        }
      ]);

    setLoading(false);

    if (error) {
      alert("Hata oluştu: " + error.message);
    } else {
      setOpen(false); // Modal'ı kapat
      setAmount(""); // Formu temizle
      setDescription("");
      onTransactionAdded(); // Listeyi/Özeti yenile
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700">
          <PlusCircle className="w-5 h-5" />
          Yeni İşlem Ekle
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Yeni Finansal İşlem Ekle</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="grid gap-4 py-4">
          <div className="grid gap-2">
            <Label htmlFor="type">İşlem Türü</Label>
            <Select value={type} onValueChange={setType}>
              <SelectTrigger>
                <SelectValue placeholder="Tür seçin" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="income">Gelir (+)</SelectItem>
                <SelectItem value="expense">Gider (-)</SelectItem>
              </SelectContent>
            </Select>
          </div>
          
          <div className="grid gap-2">
            <Label htmlFor="amount">Miktar (₺)</Label>
            <Input 
              id="amount" 
              type="number" 
              placeholder="0.00" 
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="category">Kategori</Label>
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Konaklama">Konaklama (Gelir)</SelectItem>
                <SelectItem value="Restoran">Restoran/Bar</SelectItem>
                <SelectItem value="Mutfak">Mutfak Gideri</SelectItem>
                <SelectItem value="Fatura">Fatura</SelectItem>
                <SelectItem value="Maaş">Personel Maaşı</SelectItem>
                <SelectItem value="Diğer">Diğer</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="description">Açıklama</Label>
            <Input 
              id="description" 
              placeholder="Örn: 102 nolu oda ödemesi" 
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <DialogFooter>
            <Button type="submit" disabled={loading} className="w-full bg-blue-600">
              {loading ? "Kaydediliyor..." : "İşlemi Kaydet"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}