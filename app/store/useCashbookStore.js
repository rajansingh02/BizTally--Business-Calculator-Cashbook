import { create } from 'zustand';
import {
  createCashEntry,
  deleteCashEntry,
  updateCashEntry,
  getCashbookTotals,
  listCashEntries,
  CASH_ENTRY_TYPES,
  PAYMENT_MODES,
} from '../db/cashEntriesRepo';
import { reconcileOrdersToCashbook } from '../db/ordersRepo';

const initialDraft = {
  shopId: null,
  shopName: '',
  phone: '',
  contactRef: null,
  amount: '',
  type: CASH_ENTRY_TYPES.CASH_COLLECTED,
  paymentMode: PAYMENT_MODES.CASH,
  note: '',
};

const initialFilters = {
  search: '',
  type: null,
  paymentMode: null,
  fromDate: null,
  toDate: null,
};

const initialTotals = {
  totalCollected: 0,
  totalOrders: 0,
  totalFulfilled: 0,
  totalExpenses: 0,
  totalEntries: 0,
};

export const useCashbookStore = create((set, get) => ({
  entries: [],
  draft: initialDraft,
  filters: initialFilters,
  totals: initialTotals,
  isLoading: false,
  isSaving: false,
  error: null,

  setDraftField: (field, value) => {
    set(state => ({
      draft: {
        ...state.draft,
        [field]: value,
      },
      error: null,
    }));
  },

  setDraft: values => {
    set(state => ({
      draft: {
        ...state.draft,
        ...values,
      },
      error: null,
    }));
  },

  resetDraft: () => {
    set({
      draft: initialDraft,
      error: null,
    });
  },

  setFilter: (field, value) => {
    set(state => ({
      filters: {
        ...state.filters,
        [field]: value,
      },
    }));
  },

  setFilters: values => {
    set(state => ({
      filters: {
        ...state.filters,
        ...values,
      },
    }));
  },

  resetFilters: () => {
    set({
      filters: initialFilters,
    });
  },

  loadEntries: async () => {
    const { filters } = get();

    try {
      set({
        isLoading: true,
        error: null,
      });

      let queryFilters = { ...filters };
      if (!queryFilters.fromDate && !queryFilters.toDate) {
        const now = new Date();
        const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
        const end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
        queryFilters.fromDate = start.toISOString();
        queryFilters.toDate = end.toISOString();
      }

      const entries = await listCashEntries(queryFilters);

      set({
        entries,
        isLoading: false,
      });

      return entries;
    } catch (error) {
      console.error('[loadEntries]', error);

      set({
        isLoading: false,
        error: error.message || 'Failed to load cashbook entries',
      });

      return [];
    }
  },

  loadTotals: async () => {
    const { filters } = get();

    try {

      try {
        await reconcileOrdersToCashbook();
      } catch (err) {
        console.warn('[reconcileOrdersToCashbook]', err);
      }
      let fromDate = filters.fromDate;
      let toDate = filters.toDate;

      if (!fromDate && !toDate) {
        const now = new Date();
        const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
        const end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
        fromDate = start.toISOString();
        toDate = end.toISOString();
      }

      const totals = await getCashbookTotals({
        fromDate,
        toDate,
      });

      set({ totals });

      return totals;
    } catch (error) {
      console.error('[loadTotals]', error);

      set({
        error: error.message || 'Failed to load totals',
      });

      return initialTotals;
    }
  },

  refreshCashbook: async () => {
    const { loadEntries, loadTotals } = get();

    const [entries, totals] = await Promise.all([
      loadEntries(),
      loadTotals(),
    ]);

    return {
      entries,
      totals,
    };
  },

  saveDraftEntry: async () => {
    const { draft, refreshCashbook } = get();

    if (!draft.shopName || !draft.shopName.trim()) {
      set({ error: 'Shop name is required' });
      return null;
    }

    const amount = Number(draft.amount);

    if (!Number.isFinite(amount) || amount <= 0) {
      set({ error: 'Amount must be greater than 0' });
      return null;
    }

    try {
      set({
        isSaving: true,
        error: null,
      });

      const savedEntry = await createCashEntry({
        shopId: draft.shopId,
        shopName: draft.shopName,
        phone: draft.phone || null,
        contactRef: draft.contactRef,
        amount,
        type: draft.type,
        paymentMode: draft.paymentMode,
        note: draft.note || null,
      });

      set({
        draft: initialDraft,
        isSaving: false,
      });

      await refreshCashbook();

      return savedEntry;
    } catch (error) {
      console.error('[saveDraftEntry]', error);

      set({
        isSaving: false,
        error: error.message || 'Failed to save cash entry',
      });

      return null;
    }
  },

  removeEntry: async id => {
    if (!id) {
      set({ error: 'Entry id is required' });
      return false;
    }

    try {
      set({
        isLoading: true,
        error: null,
      });

      await deleteCashEntry(id);

      await get().refreshCashbook();

      set({
        isLoading: false,
      });

      return true;
    } catch (error) {
      console.error('[removeEntry]', error);

      set({
        isLoading: false,
        error: error.message || 'Failed to delete entry',
      });

      return false;
    }
  },

  clearPendingPayment: async id => {
    if (!id) {
      set({ error: 'Entry id is required' });
      return false;
    }

    try {
      set({ isLoading: true, error: null });

      const entry = get().entries.find(e => e.id === id);

      if (!entry) {
        set({ isLoading: false, error: 'Entry not found' });
        return false;
      }

      await updateCashEntry(id, {
        shopName: entry.shop_name,
        phone: entry.phone,
        amount: entry.amount,
        type: CASH_ENTRY_TYPES.CASH_COLLECTED,
        paymentMode: entry.payment_mode,
        note: entry.note,
      });

      await get().refreshCashbook();

      set({ isLoading: false });

      return true;
    } catch (error) {
      console.error('[clearPendingPayment]', error);

      set({
        isLoading: false,
        error: error.message || 'Failed to clear pending payment',
      });

      return false;
    }
  },

  clearCashbookStore: () => {
    set({
      entries: [],
      draft: initialDraft,
      filters: initialFilters,
      totals: initialTotals,
      isLoading: false,
      isSaving: false,
      error: null,
    });
  },
}));