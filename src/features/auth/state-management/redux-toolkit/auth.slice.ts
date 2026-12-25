// The auth slice: reducer plus async thunks.
//
// Thunks run the side effects (through the shared session functions) and the
// reducer reacts to their lifecycle actions. Components never set state
// directly; they dispatch.

import {
  createAsyncThunk,
  createSlice,
  Dispatch,
  PayloadAction,
} from '@reduxjs/toolkit';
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

// A hand-written thunk, not createAsyncThunk, on purpose. createAsyncThunk
// copies its argument into every action it dispatches (`meta.arg`), which
// would put the tokens in front of Redux DevTools, logging middleware and
// crash reporters. Here the tokens are stored first and the action that
// follows carries nothing.
export const signIn = (tokens: AuthTokens) => async (dispatch: Dispatch) => {
  await persistSession(tokens);
  dispatch(signedIn());
};

export const signOut = createAsyncThunk('auth/signOut', () => clearSession());

const initialState: AuthState = {
  status: 'loading',
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    sessionRestored: (state, action: PayloadAction<boolean>) => {
      state.status = action.payload ? 'signedIn' : 'signedOut';
    },
    signedIn: state => {
      state.status = 'signedIn';
    },
    sessionEnded: state => {
      state.status = 'signedOut';
    },
  },
  extraReducers: builder => {
    builder.addCase(signOut.fulfilled, state => {
      state.status = 'signedOut';
    });
  },
});

export const { sessionRestored, signedIn, sessionEnded } = authSlice.actions;
export const authReducer = authSlice.reducer;
