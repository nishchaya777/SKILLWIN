'use client';

import { useEffect, useState } from 'react';
import { ArrowDownCircle, ArrowUpCircle, IndianRupee, Lock } from 'lucide-react';
import { useWalletStore } from '@/stores/wallet-store';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { Badge } from '@/components/ui/badge';
import { Table, Thead, Tbody, Tr, Th, Td } from '@/components/ui/table';
import { Spinner } from '@/components/ui/spinner';
import { EmptyState } from '@/components/ui/empty-state';
import { toast } from 'sonner';

function formatCurrency(amount: number) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency', currency: 'INR', maximumFractionDigits: 2,
  }).format(amount);
}

function statusBadge(status: string) {
  const map: Record<string, 'success' | 'warning' | 'danger' | 'default'> = {
    completed: 'success', pending: 'warning', processing: 'warning',
    failed: 'danger', reversed: 'danger',
  };
  return <Badge variant={map[status] || 'default'}>{status}</Badge>;
}

export default function WalletPage() {
  const {
    wallet, transactions, transactionsMeta, isLoading,
    fetchBalance, fetchTransactions, initiateDeposit, requestWithdrawal,
  } = useWalletStore();

  const [showDeposit, setShowDeposit] = useState(false);
  const [showWithdraw, setShowWithdraw] = useState(false);
  const [amount, setAmount] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    fetchBalance();
    fetchTransactions(1);
  }, [fetchBalance, fetchTransactions]);

  async function handleDeposit() {
    const num = parseFloat(amount);
    if (!num || num < 100) { toast.error('Minimum deposit is ₹100'); return; }
    try {
      await initiateDeposit(num);
      toast.success(`Deposit order created: ₹${num}`);
      setShowDeposit(false); setAmount(''); fetchBalance();
    } catch (err: any) { toast.error(err.message); }
  }

  async function handleWithdraw() {
    const num = parseFloat(amount);
    if (!num || num < 100) { toast.error('Minimum withdrawal is ₹100'); return; }
    try {
      await requestWithdrawal(num);
      toast.success('Withdrawal request submitted');
      setShowWithdraw(false); setAmount(''); fetchBalance(); fetchTransactions(1);
    } catch (err: any) { toast.error(err.message); }
  }

  function handlePageChange(newPage: number) {
    setPage(newPage); fetchTransactions(newPage);
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Wallet</h1>
        <div className="flex gap-2">
          <Button onClick={() => setShowDeposit(true)}>
            <ArrowDownCircle className="w-4 h-4 mr-1.5" /> Add Money
          </Button>
          <Button variant="outline" onClick={() => setShowWithdraw(true)}>
            <ArrowUpCircle className="w-4 h-4 mr-1.5" /> Withdraw
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card><CardContent className="py-5">
          <div className="flex items-center gap-2 mb-2"><IndianRupee className="w-4 h-4 text-gray-400" /><span className="text-xs font-medium text-gray-500 uppercase tracking-wider">Available</span></div>
          <p className="text-2xl font-bold text-gray-900">{wallet ? formatCurrency(wallet.balance) : '--'}</p>
        </CardContent></Card>
        <Card><CardContent className="py-5">
          <div className="flex items-center gap-2 mb-2"><Lock className="w-4 h-4 text-gray-400" /><span className="text-xs font-medium text-gray-500 uppercase tracking-wider">Locked</span></div>
          <p className="text-2xl font-bold text-warning">{wallet ? formatCurrency(wallet.lockedBalance) : '--'}</p>
        </CardContent></Card>
        <Card><CardContent className="py-5">
          <span className="text-xs font-medium text-gray-500 uppercase tracking-wider">Total Deposited</span>
          <p className="text-2xl font-bold text-primary mt-2">{wallet ? formatCurrency(wallet.totalDeposited) : '--'}</p>
        </CardContent></Card>
        <Card><CardContent className="py-5">
          <span className="text-xs font-medium text-gray-500 uppercase tracking-wider">Total Won</span>
          <p className="text-2xl font-bold text-success mt-2">{wallet ? formatCurrency(wallet.totalWon) : '--'}</p>
        </CardContent></Card>
      </div>

      <Card><CardContent>
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Transaction History</h2>
        {isLoading ? (
          <div className="flex justify-center py-8"><Spinner /></div>
        ) : transactions.length === 0 ? (
          <EmptyState title="No transactions yet" description="Your transaction history will appear here" />
        ) : (
          <>
            <Table><Thead><Tr><Th>Date</Th><Th>Type</Th><Th>Amount</Th><Th>Status</Th></Tr></Thead>
              <Tbody>{transactions.map((t) => (
                <Tr key={t.id}>
                  <Td>{new Date(t.createdAt).toLocaleDateString('en-IN')}</Td>
                  <Td className="capitalize">{t.type.replace(/_/g, ' ')}</Td>
                  <Td className={Number(t.amount) >= 0 ? 'text-success font-medium' : 'text-danger font-medium'}>
                    {Number(t.amount) >= 0 ? '+' : ''}{formatCurrency(Number(t.amount))}
                  </Td>
                  <Td>{statusBadge(t.status)}</Td>
                </Tr>
              ))}</Tbody>
            </Table>
            {transactionsMeta.totalPages > 1 && (
              <div className="flex items-center justify-center gap-2 mt-4">
                <Button variant="outline" onClick={() => handlePageChange(page - 1)} disabled={page <= 1} className="text-xs px-3 py-1.5">Previous</Button>
                <span className="text-sm text-gray-500">Page {page} of {transactionsMeta.totalPages}</span>
                <Button variant="outline" onClick={() => handlePageChange(page + 1)} disabled={page >= transactionsMeta.totalPages} className="text-xs px-3 py-1.5">Next</Button>
              </div>
            )}
          </>
        )}
      </CardContent></Card>

      <Modal isOpen={showDeposit} onClose={() => setShowDeposit(false)} title="Add Money">
        <div className="space-y-4">
          <Input label="Amount (₹)" type="number" min={100} placeholder="Enter amount (min ₹100)" value={amount} onChange={(e) => setAmount(e.target.value)} />
          <div className="flex gap-2">
            {[500, 1000, 2000, 5000].map((v) => (
              <button key={v} onClick={() => setAmount(String(v))} className="px-3 py-1.5 text-xs font-medium border border-gray-200 rounded-lg hover:border-primary hover:text-primary transition-colors">₹{v}</button>
            ))}
          </div>
          <Button className="w-full" onClick={handleDeposit}>Proceed to Pay</Button>
        </div>
      </Modal>

      <Modal isOpen={showWithdraw} onClose={() => setShowWithdraw(false)} title="Withdraw">
        <div className="space-y-4">
          <p className="text-sm text-gray-500">Available balance: {wallet ? formatCurrency(wallet.balance) : '₹0'}</p>
          <Input label="Amount (₹)" type="number" min={100} placeholder="Enter amount (min ₹100)" value={amount} onChange={(e) => setAmount(e.target.value)} />
          <p className="text-xs text-gray-400">30% TDS will be deducted on net winnings as per Section 194BA.</p>
          <Button className="w-full" onClick={handleWithdraw}>Request Withdrawal</Button>
        </div>
      </Modal>
    </div>
  );
}
