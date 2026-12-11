
import { configureStore, createSlice } from "@reduxjs/toolkit";

const complaintFiltersSlice = createSlice({
  name: "complaintFilters",
  initialState: {
    status: "All",
    search: "",
  },
  reducers: {
    setStatusFilter(state, action) {
      state.status = action.payload;
    },
    setSearchFilter(state, action) {
      state.search = action.payload;
    },
    resetFilters(state) {
      state.status = "All";
      state.search = "";
    },
  },
});

export const {
  setStatusFilter,
  setSearchFilter,
  resetFilters,
} = complaintFiltersSlice.actions;

export const store = configureStore({
  reducer: {
    complaintFilters: complaintFiltersSlice.reducer,
  },
});
