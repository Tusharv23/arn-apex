export const transactionService = {
  async getUserTransactions(userId: string, filters = {}) {
    const params = new URLSearchParams(filters as any);
    const response = await fetch(`/api/user/${userId}/transactions?${params}`);
    return response.json();
  },

  async getTransactionById(transactionId: string) {
    const response = await fetch(`/api/transactions/${transactionId}`);
    return response.json();
  },

  subscribeToUpdates(callback: (data: any) => void) {
    const ws = new WebSocket('ws://localhost:3001');
    
    ws.onmessage = (event) => {
      const message = JSON.parse(event.data);
      if (message.type === 'TRANSACTION_UPDATE') {
        callback(message.data);
      }
    };

    return () => ws.close();
  }
};
