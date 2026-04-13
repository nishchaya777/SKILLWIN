'use client';

import { useEffect, useState, useCallback } from 'react';
import Script from 'next/script';
import { ArrowDownCircle, ArrowUpCircle, IndianRupee, Lock, TrendingUp, Trophy } from 'lucide-react';
import { motion } from 'framer-motion';
import { useWalletStore } from '@/stores/wallet-store';
import { useAuthStore } from '@/stores/auth-store';
import { cn } from '@/lib/cn';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { GlowButton } from '@/components/ui/glow-button';
import { Input } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { Badge } from '@/components/ui/badge';
import { Table, Thead, Tbody, Tr, Th, Td } from '@/components/ui/table';
import { Spinner } from '@/components/ui/spinner';
import { EmptyState } from '@/components/ui/empty-state';
import { StatCard } from '@/components/ui/stat-card';
import { GradientText } from '@/components/ui/gradient-text';
import { toast } from 'sonner';

declare global {
  interface Window {
    Razorpay: any;
  }
}

function formatCurrency(amount: number) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(amount);
}

function statusBadge(status: string) {
  const map: Record<string, 'success' | 'warning' | 'danger' | 'default'> = {
    completed: 'success',
    pending: 'warning',
    processing: 'warning',
    failed: 'danger',
    reversed: 'danger',
  };
  return <Badge variant={map[status] || 'default'}>{status}</Badge>;
}

const stagger = {
  hidden: {},
  visible: {
    transition: { staggerChildren: 0.08 },
  },
};

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.4, ease: 'easeOut' },
  },
};

export default function WalletPage() {
  const {
    wallet, transactions, transactionsMeta, isLoading,
    fetchBalance, fetchTransactions, initiateDeposit, verifyDeposit, requestWithdrawal,
  } = useWalletStore();
  const { user } = useAuthStore();

  const [showDeposit, setShowDeposit] = useState(false);
  const [showWithdraw, setShowWithdraw] = useState(false);
  const [amount, setAmount] = useState('');
  const [page, setPage] = useState(1);
  const [paying, setPaying] = useState(false);

  useEffect(() => {
    fetchBalance();
    fetchTransactions(1);
  }, [fetchBalance, fetchTransactions]);

  const openRazorpayCheckout = useCallback(
    (order: any, depositAmount: number) => {
      if (!window.Razorpay) {
        toast.error('Payment SDK not loaded. Please refresh and try again.');
        return;
      }

      const options = {
        key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
        amount: order.amount,
        currency: order.currency || 'INR',
        name: 'SkillWin',
        description: `Add ₹${depositAmount} to wallet`,
        order_id: order.orderId,
        prefill: {
          email: user?.email || '',
          contact: user?.phone || '',
        },
        theme: { color: '#6366f1' },
        handler: async (response: any) => {
          try {
            await verifyDeposit(
              response.razorpay_order_id,
              response.razorpay_payment_id,
              response.razorpay_signature,
            );
            toast.success(`₹${depositAmount} added to wallet`);
            fetchBalance();
            fetchTransactions(1);
          } catch {
            toast.error('Payment verification failed. Contact support if amount was deducted.');
          }
        },
        modal: {
          ondismiss: () => {
            setPaying(false);
            toast.info('Payment cancelled');
          },
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', (response: any) => {
        setPaying(false);
        toast.error(response.error?.description || 'Payment failed');
      });
      rzp.open();
    },
    [user, verifyDeposit, fetchBalance, fetchTransactions],
  );

  async function handleDeposit() {
    const num = parseFloat(amount);
    if (!num || num < 100) {
      toast.error('Minimum deposit is ₹100');
      return;
    }
    setPaying(true);
    try {
      const order = await initiateDeposit(num);
      setShowDeposit(false);
      setAmount('');
      openRazorpayCheckout(order, num);
    } catch (err: any) {
      setPaying(false);
      toast.error(err.message);
    }
  }

  async function handleWithdraw() {
    const num = parseFloat(amount);
    if (!num || num < 100) {
      toast.error('Minimum withdrawal is ₹100');
      return;
    }
    try {
      await requestWithdrawal(num);
      toast.success('Withdrawal request submitted');
      setShowWithdraw(false);
      setAmount('');
      fetchBalance();
      fetchTransactions(1);
    } catch (err: any) {
      toast.error(err.message);
    }
  }

  function handlePageChange(newPage: number) {
    setPage(newPage);
    fetchTransactions(newPage);
  }

  return (
    <>
    <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="lazyOnload" />
    <motion.div
      className="space-y-6"
      variants={stagger}
      initial="hidden"
      animate="visible"
    >
      {/* Header */}
      <motion.div className="flex items-center justify-between" variants={fadeUp}>
        <GradientText as="h1" className="text-2xl font-bold">
          Wallet
        </GradientText>
        <div className="flex gap-3">
          <GlowButton onClick={() => setShowDeposit(true)}>
            <ArrowDownCircle className="w-4 h-4 mr-1.5" />
            Add Money
          </GlowButton>
          <Button variant="outline" onClick={() => setShowWithdraw(true)}>
            <ArrowUpCircle className="w-4 h-4 mr-1.5" />
            Withdraw
          </Button>
        </div>
      </motion.div>

      {/* Balance Stat Cards */}
      <motion.div
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
        variants={stagger}
      >
        <motion.div variants={fadeUp}>
          <StatCard
            icon={<IndianRupee className="w-5 h-5 text-primary-400" />}
            label="Available Balance"
            value={wallet ? formatCurrency(wallet.balance) : '--'}
            variant="gradient"
          />
        </motion.div>
        <motion.div variants={fadeUp}>
          <StatCard
            icon={<Lock className="w-5 h-5 text-warning-400" />}
            label="Locked Balance"
            value={wallet ? formatCurrency(wallet.lockedBalance) : '--'}
          />
        </motion.div>
        <motion.div variants={fadeUp}>
          <StatCard
            icon={<TrendingUp className="w-5 h-5 text-accent" />}
            label="Total Deposited"
            value={wallet ? formatCurrency(wallet.totalDeposited) : '--'}
          />
        </motion.div>
        <motion.div variants={fadeUp}>
          <StatCard
            icon={<Trophy className="w-5 h-5 text-success-400" />}
            label="Total Won"
            value={wallet ? formatCurrency(wallet.totalWon) : '--'}
          />
        </motion.div>
      </motion.div>

      {/* Transaction History */}
      <motion.div variants={fadeUp}>
        <Card>
          <CardContent>
            <h2 className="text-lg font-semibold text-slate-100 mb-4">
              Transaction History
            </h2>
            {isLoading ? (
              <div className="flex justify-center py-8"><Spinner /></div>
            ) : transactions.length === 0 ? (
              <EmptyState
                title="No transactions yet"
                description="Your transaction history will appear here"
              />
            ) : (
              <>
                <Table>
                  <Thead>
                    <Tr>
                      <Th>Date</Th>
                      <Th>Type</Th>
                      <Th>Amount</Th>
                      <Th>Status</Th>
                    </Tr>
                  </Thead>
                  <Tbody>
                    {transactions.map((t) => (
                      <Tr key={t.id}>
                        <Td className="text-slate-400">
                          {new Date(t.createdAt).toLocaleDateString('en-IN')}
                        </Td>
                        <Td className="capitalize text-slate-300">
                          {t.type.replace(/_/g, ' ')}
                        </Td>
                        <Td
                          className={cn(
                            'font-mono font-medium',
                            Number(t.amount) >= 0
                              ? 'text-success-400'
                              : 'text-danger-400',
                          )}
                        >
                          {Number(t.amount) >= 0 ? '+' : ''}
                          {formatCurrency(Number(t.amount))}
                        </Td>
                        <Td>{statusBadge(t.status)}</Td>
                      </Tr>
                    ))}
                  </Tbody>
                </Table>
                {transactionsMeta.totalPages > 1 && (
                  <div className="flex items-center justify-center gap-2 mt-4">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handlePageChange(page - 1)}
                      disabled={page <= 1}
                    >
                      Previous
                    </Button>
                    <span className="text-sm text-slate-400">
                      Page {page} of {transactionsMeta.totalPages}
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handlePageChange(page + 1)}
                      disabled={page >= transactionsMeta.totalPages}
                    >
                      Next
                    </Button>
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {/* Deposit Modal */}
      <Modal isOpen={showDeposit} onClose={() => setShowDeposit(false)} title="Add Money">
        <div className="space-y-4">
          <Input
            label="Amount (₹)"
            type="number"
            min={100}
            placeholder="Enter amount (min ₹100)"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
          <div className="flex gap-2">
            {[500, 1000, 2000, 5000].map((v) => (
              <button
                key={v}
                onClick={() => setAmount(String(v))}
                className={cn(
                  'px-3 py-1.5 text-xs font-medium rounded-lg transition-all duration-200',
                  'border border-surface-200 text-slate-300',
                  'hover:border-primary/40 hover:text-primary-400 hover:shadow-glow-sm',
                  'bg-surface-200/30',
                )}
              >
                ₹{v}
              </button>
            ))}
          </div>
          <GlowButton className="w-full" onClick={handleDeposit} isLoading={paying}>
            Proceed to Pay
          </GlowButton>
        </div>
      </Modal>

      {/* Withdraw Modal */}
      <Modal isOpen={showWithdraw} onClose={() => setShowWithdraw(false)} title="Withdraw">
        <div className="space-y-4">
          <p className="text-sm text-slate-400">
            Available balance: {wallet ? formatCurrency(wallet.balance) : '₹0'}
          </p>
          <Input
            label="Amount (₹)"
            type="number"
            min={100}
            placeholder="Enter amount (min ₹100)"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
          <p className="text-xs text-slate-500">
            30% TDS will be deducted on net winnings as per Section 194BA.
          </p>
          <Button className="w-full" onClick={handleWithdraw}>
            Request Withdrawal
          </Button>
        </div>
      </Modal>
    </motion.div>
    </>
  );
}
