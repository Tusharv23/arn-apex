import { useState } from 'react';
import { apiEndpoints } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';

export const useStaking = () => {
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const stakeTokens = async (poolId: string, amount: number, userId: string) => {
    setLoading(true);
    try {
      const response = await apiEndpoints.defi.stake(poolId, { userId, amount });

      if (response.success) {
        toast({
          title: "Staking Initiated",
          description: `Successfully staked ${amount} tokens. Transaction is being processed.`,
        });
        return response.data;
      }
    } catch (error: any) {
      toast({
        title: "Staking Failed",
        description: error.response?.data?.message || "Failed to stake tokens",
        variant: "destructive",
      });
      throw error;
    } finally {
      setLoading(false);
    }
  };

  return { stakeTokens, loading };
};
