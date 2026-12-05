import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ApiRequestError, requestJson } from "@/core/api/client";
import { patientServiceCreditSchema, type ServiceCreditAction } from "../schemas/serviceCredit";

const endpoint = "/api/panels/bank-credit";
const key = ["panels", "patient", "bank-credit"] as const;

const read = async (options: RequestInit) => patientServiceCreditSchema.parse(await requestJson(endpoint, options));

export const usePatientServiceCredit = () => useQuery({
  queryKey: key,
  queryFn: ({ signal }) => read({ signal }),
  retry: false,
});

export function useServiceCreditMutation() {
  const client = useQueryClient();
  return useMutation({
    scope: { id: key.join("/") },
    mutationFn: (action: ServiceCreditAction) => read({
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(action),
    }),
    onMutate: () => client.cancelQueries({ queryKey: key, exact: true }),
    onSuccess: (data) => client.setQueryData(key, data),
    onError: async (error) => {
      if (error instanceof ApiRequestError && error.status === 401) window.location.assign("/login");
      await client.invalidateQueries({ queryKey: key, exact: true });
    },
    retry: false,
  });
}
