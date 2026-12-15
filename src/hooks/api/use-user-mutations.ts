import { useMutation, useQueryClient } from "@tanstack/react-query";
import { liquid } from "@/service/liquid";

export const useUpdateUser = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: any) => {
      const response = await liquid.admin.users.update(data);
      return response.data;
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["user", variables.target] });
      queryClient.invalidateQueries({ queryKey: ["users"] });
    },
  });
};

export const useUpdateSubscription = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: any) => {
      const response = await liquid.admin.users.setSubscription(data);
      return response.data;
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["user", variables.target] });
      queryClient.invalidateQueries({ queryKey: ["users"] });
    },
  });
};

export const useUpdateCustomData = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: any) => {
      const response = await liquid.admin.users.setCustomData(data);
      return response.data;
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["user", variables.target] });
      queryClient.invalidateQueries({ queryKey: ["users"] });
    },
  });
};

export const useUpdateCredits = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: any) => {
      const response = await liquid.admin.users.setCredits(data);
      return response.data;
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["user", variables.target] });
      queryClient.invalidateQueries({ queryKey: ["users"] });
    },
  });
};

export const useVerifyUser = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: any) => {
      const response = await liquid.admin.users.verify(data);
      return response.data;
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["user", variables.target] });
      queryClient.invalidateQueries({ queryKey: ["users"] });
    },
  });
};

export const useBanUser = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: any) => {
      const response = await liquid.admin.users.ban(data);
      return response.data;
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["user", variables.target] });
      queryClient.invalidateQueries({ queryKey: ["users"] });
    },
  });
};

export const useRestrictUser = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: any) => {
      const response = await liquid.admin.users.restrict(data);
      return response.data;
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["user", variables.target] });
      queryClient.invalidateQueries({ queryKey: ["users"] });
    },
  });
};

export const useUpdateAccess = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: any) => {
      const response = await liquid.admin.users.setAccess(data);
      return response.data;
    },
    onSuccess: (_data, variables) => {
      if (variables.targets && variables.targets.length > 0) {
        variables.targets.forEach((target: string) => {
          queryClient.invalidateQueries({ queryKey: ["user", target] });
        });
      }
      queryClient.invalidateQueries({ queryKey: ["users"] });
      queryClient.invalidateQueries({ queryKey: ["roles"] });
      queryClient.invalidateQueries({ queryKey: ["applications"] });
    },
  });
};

export const useDeleteUserPasskey = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ passkeyId }: { passkeyId: string; userId: string }) => {
      const response = await liquid.admin.users.deletePasskey({ passkeyId });
      if (!response.ok) {
        const errData: any = response.data;
        throw new Error(
          errData?.error || errData?.message || "Failed to delete passkey"
        );
      }
      return response.data;
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: ["userPasskeys", variables.userId],
      });
    },
  });
};

export const useDeleteUser = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      target,
      permanent = false,
    }: {
      target: string;
      permanent?: boolean;
    }) => {
      const response = permanent
        ? await liquid.admin.users.permanentDelete({ target })
        : await liquid.admin.users.delete({ target, permanent: false });

      if (!response.ok) {
        const errData: any = response.data;
        throw new Error(
          errData?.additionalInfo?.message ||
            errData?.error ||
            errData?.message ||
            "Failed to delete account"
        );
      }
      return response.data;
    },
    onSuccess: (_data, variables) => {
      queryClient.removeQueries({ queryKey: ["user", variables.target] });
      queryClient.invalidateQueries({ queryKey: ["users"] });
    },
  });
};
