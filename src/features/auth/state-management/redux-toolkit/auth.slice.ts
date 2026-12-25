// The auth slice: reducer plus async thunks.
//
// Thunks run the side effects (through the shared session functions) and the
// reducer reacts to their lifecycle actions. Components never set state
// directly; they dispatch.

import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import type { AuthTokens } from '@services';
import {
  clearSession,
  hasStoredSession,
  persistSession,
  verifySession,
} from '../../auth.session';
import type { AuthState } from '../../auth.types';

export const restoreSession = createAsyncThunk(
  'auth/restoreSession',
  async (_: void, { dispatch }) => {
    const hasSession = await hasStoredSession();
    dispatch(sessionRestored(hasSession));

    if (hasSession && (await verifySession()) === 'rejected') {
      dispatch(sessionEnded());
    }
  },
);

export const signIn = createAsyncThunk('auth/signIn', (tokens: AuthTokens) =>
  persistSession(tokens),
);

export const signOut = createAsyncThunk('auth/signOut', () => clearSession());

const initialState: AuthState = {
  status: 'loading',
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    sessionRestored: (state, action: { type: string; payload: boolean }) => {
      state.status = action.payload ? 'signedIn' : 'signedOut';
    },
    sessionEnded: state => {
      state.status = 'signedOut';
    },
  },
  extraReducers: builder => {
    builder
      .addCase(signIn.fulfilled, state => {
        state.status = 'signedIn';
      })
      .addCase(signOut.fulfilled, state => {
        state.status = 'signedOut';
      });
  },
});

export const { sessionRestored, sessionEnded } = authSlice.actions;
export const authReducer = authSlice.reducer;
