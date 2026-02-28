import React, { useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useTransactions } from '@/hooks/useTransactions';
import { Clock, CheckCircle, XCircle, ExternalLink, Eye, ChevronRight } from 'lucide-react';

export default function Transactions() {
  const { userId } = useParams();
  const navigate = useNavigate();
  const { businessTransactions, transactionIntents, loading } = useTransactions(userId!);
  const [selectedTransaction, setSelectedTransaction] = useState<any>(null);

  const getStatusIcon = (status: string) => {
    switch (status.toLowerCase()) {
      case 'pending':
        return <Clock className="h-4 w-4 text-yellow-500" />;
      case 'confirmed':
      case 'completed':
      case 'success':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'failed':
        return <XCircle className="h-4 w-4 text-red-500" />;
      default:
        return <Clock className="h-4 w-4 text-gray-500" />;
    }
  };

  const getStatusBadge = (status: string) => {
    const variant = status.toLowerCase() === 'pending' ? 'secondary' : 
                   status.toLowerCase() === 'confirmed' || status.toLowerCase() === 'completed' || status.toLowerCase() === 'success' ? 'default' : 
                   'destructive';
    
    return (
      <Badge variant={variant} className="flex items-center gap-1">
        {getStatusIcon(status)}
        {status.toUpperCase()}
      </Badge>
    );
  };

  const formatTransactionType = (type: string) => {
    return type.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  };

  const formatAmount = (tx: any) => {
    // For swap transactions, show the input token and amount
    if (tx.type === 'swap' && tx.metadata) {
      const { tokenIn, amountIn } = tx.metadata;
      const amount = amountIn ?? tx.amount ?? 0;
      return `${Number(amount).toLocaleString()} ${tokenIn || 'ARNX'}`;
    }
    // For other transactions, use amount field
    return `${Number(tx.amount ?? 0).toLocaleString()} ARNX`;
  };

  // Merge business transactions with their blockchain intents
  const mergedTransactions = useMemo(() => {
    return businessTransactions.map(tx => {
      // Find matching blockchain intent by businessTransactionId
      const intent = transactionIntents.find(
        intent => intent.businessTransactionId === tx.id
      );
      return {
        ...tx,
        blockchainIntent: intent
      };
    });
  }, [businessTransactions, transactionIntents]);

  if (loading) {
    return (
      <div className="min-h-screen bg-background pt-[var(--navbar-h)] p-6">
        <div className="max-w-6xl mx-auto">
          <div className="animate-pulse space-y-4">
            <div className="h-8 bg-muted rounded w-1/4"></div>
            <div className="h-64 bg-muted rounded"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pt-[var(--navbar-h)] p-6">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Transaction History</h1>
            <p className="text-muted-foreground">
              View your transaction history and blockchain confirmations
            </p>
          </div>
          <Button onClick={() => navigate(-1)} variant="outline">
            Back
          </Button>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>All Transactions</CardTitle>
          </CardHeader>
          <CardContent>
            {mergedTransactions.length === 0 ? (
              <p className="text-muted-foreground text-center py-8">
                No transactions yet
              </p>
            ) : (
              <div className="space-y-4">
                {mergedTransactions.map((tx) => (
                  <div 
                    key={tx.id} 
                    className={`p-4 border rounded-lg ${tx.blockchainIntent ? 'cursor-pointer hover:bg-muted/50 transition-colors' : ''}`}
                    onClick={() => tx.blockchainIntent && setSelectedTransaction(tx)}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4 flex-1">
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <p className="font-medium">{formatTransactionType(tx.type)}</p>
                            {tx.blockchainIntent && tx.blockchainIntent.mockTxHash && tx.blockchainIntent.mockTxHash !== 'pending' && (
                              <Badge variant="outline" className="text-xs">
                                Blockchain Verified
                              </Badge>
                            )}
                          </div>
                          <p className="text-sm text-muted-foreground">
                            {new Date(tx.timestamp).toLocaleString()}
                          </p>
                          {tx.blockchainIntent && tx.blockchainIntent.mockTxHash && tx.blockchainIntent.mockTxHash !== 'pending' && (
                            <p className="text-xs text-muted-foreground font-mono mt-1">
                              TX: {tx.blockchainIntent.mockTxHash.substring(0, 20)}...
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="text-right">
                          {tx.amount && (
                            <p className="font-medium">{formatAmount(tx)}</p>
                          )}
                          {tx.blockchainIntent && getStatusBadge(tx.blockchainIntent.status)}
                        </div>
                        {tx.blockchainIntent && (
                          <ChevronRight className="h-5 w-5 text-muted-foreground" />
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Transaction Details Modal */}
        {selectedTransaction && selectedTransaction.blockchainIntent && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
            <Card className="w-full max-w-2xl max-h-[80vh] overflow-y-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  Transaction Details
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setSelectedTransaction(null)}
                  >
                    ×
                  </Button>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Business Transaction Info */}
                <div>
                  <h3 className="text-lg font-semibold mb-3">Business Transaction</h3>
                  <div className="grid grid-cols-2 gap-4 p-4 bg-muted/50 rounded-lg">
                    <div>
                      <label className="text-sm font-medium">Transaction ID</label>
                      <p className="text-sm text-muted-foreground font-mono">
                        {selectedTransaction.id}
                      </p>
                    </div>
                    <div>
                      <label className="text-sm font-medium">Type</label>
                      <p className="text-sm text-muted-foreground">
                        {formatTransactionType(selectedTransaction.type)}
                      </p>
                    </div>
                    <div>
                      <label className="text-sm font-medium">Status</label>
                      <div className="mt-1">
                        {selectedTransaction.blockchainIntent && getStatusBadge(selectedTransaction.blockchainIntent.status)}
                      </div>
                    </div>
                    <div>
                      <label className="text-sm font-medium">Timestamp</label>
                      <p className="text-sm text-muted-foreground">
                        {new Date(selectedTransaction.timestamp).toLocaleString()}
                      </p>
                    </div>
                    {selectedTransaction.amount && (
                      <div className="col-span-2">
                        <label className="text-sm font-medium">Amount</label>
                        <p className="text-sm text-muted-foreground">
                          {formatAmount(selectedTransaction)}
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Blockchain Intent Info */}
                <div>
                  <h3 className="text-lg font-semibold mb-3">Blockchain Verification</h3>
                  <div className="grid grid-cols-2 gap-4 p-4 bg-muted/50 rounded-lg">
                    <div>
                      <label className="text-sm font-medium">Intent ID</label>
                      <p className="text-sm text-muted-foreground font-mono">
                        {selectedTransaction.blockchainIntent.id}
                      </p>
                    </div>
                    <div>
                      <label className="text-sm font-medium">Intent Status</label>
                      <div className="mt-1">
                        {getStatusBadge(selectedTransaction.blockchainIntent.status)}
                      </div>
                    </div>
                    <div className="col-span-2">
                      <label className="text-sm font-medium">Transaction Hash</label>
                      <p className="text-sm text-muted-foreground font-mono break-all">
                        {selectedTransaction.blockchainIntent.mockTxHash && selectedTransaction.blockchainIntent.mockTxHash !== 'pending' 
                          ? selectedTransaction.blockchainIntent.mockTxHash 
                          : 'Waiting for blockchain...'}
                      </p>
                    </div>
                    <div>
                      <label className="text-sm font-medium">Created</label>
                      <p className="text-sm text-muted-foreground">
                        {new Date(selectedTransaction.blockchainIntent.createdAt).toLocaleString()}
                      </p>
                    </div>
                    <div>
                      <label className="text-sm font-medium">Confirmed</label>
                      <p className="text-sm text-muted-foreground">
                        {new Date(selectedTransaction.blockchainIntent.updatedAt).toLocaleString()}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Metadata */}
                {selectedTransaction.blockchainIntent.metadata && (
                  <div>
                    <h3 className="text-lg font-semibold mb-3">Additional Details</h3>
                    <pre className="text-xs bg-muted p-3 rounded overflow-x-auto">
                      {JSON.stringify(selectedTransaction.blockchainIntent.metadata, null, 2)}
                    </pre>
                  </div>
                )}

                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => window.open(`https://etherscan.io/tx/${selectedTransaction.blockchainIntent.mockTxHash}`, '_blank')}
                  >
                    <ExternalLink className="h-4 w-4 mr-1" />
                    View on Explorer
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}
