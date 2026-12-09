import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import {
  DEFAULT_PAGE_SIZE,
  type PageSizeOption,
} from '@/lib/helpers/pagination';

export interface UiState {
  selectedOrderId: number | null;
  productTypeFilter: string;
  productSpecificationFilter: string;
  searchQuery: string;
  isMobileNavOpen: boolean;
  ordersPage: number;
  ordersPageSize: PageSizeOption;
  productsPage: number;
  productsPageSize: PageSizeOption;
}

const initialState: UiState = {
  selectedOrderId: null,
  productTypeFilter: '',
  productSpecificationFilter: '',
  searchQuery: '',
  isMobileNavOpen: false,
  ordersPage: 1,
  ordersPageSize: DEFAULT_PAGE_SIZE,
  productsPage: 1,
  productsPageSize: DEFAULT_PAGE_SIZE,
};

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    setSelectedOrderId(state, action: PayloadAction<number | null>) {
      state.selectedOrderId = action.payload;
    },
    clearSelectedOrder(state) {
      state.selectedOrderId = null;
    },
    setProductTypeFilter(state, action: PayloadAction<string>) {
      state.productTypeFilter = action.payload;
      state.productsPage = 1;
    },
    setProductSpecificationFilter(state, action: PayloadAction<string>) {
      state.productSpecificationFilter = action.payload;
      state.productsPage = 1;
    },
    setSearchQuery(state, action: PayloadAction<string>) {
      state.searchQuery = action.payload;
      state.ordersPage = 1;
      state.productsPage = 1;
    },
    setOrdersPage(state, action: PayloadAction<number>) {
      state.ordersPage = Math.max(1, Math.trunc(action.payload));
    },
    setOrdersPageSize(state, action: PayloadAction<PageSizeOption>) {
      state.ordersPageSize = action.payload;
      state.ordersPage = 1;
    },
    setProductsPage(state, action: PayloadAction<number>) {
      state.productsPage = Math.max(1, Math.trunc(action.payload));
    },
    setProductsPageSize(state, action: PayloadAction<PageSizeOption>) {
      state.productsPageSize = action.payload;
      state.productsPage = 1;
    },
    setMobileNavOpen(state, action: PayloadAction<boolean>) {
      state.isMobileNavOpen = action.payload;
    },
    toggleMobileNav(state) {
      state.isMobileNavOpen = !state.isMobileNavOpen;
    },
  },
});

export const {
  setSelectedOrderId,
  clearSelectedOrder,
  setProductTypeFilter,
  setProductSpecificationFilter,
  setSearchQuery,
  setOrdersPage,
  setOrdersPageSize,
  setProductsPage,
  setProductsPageSize,
  setMobileNavOpen,
  toggleMobileNav,
} = uiSlice.actions;

export default uiSlice.reducer;
