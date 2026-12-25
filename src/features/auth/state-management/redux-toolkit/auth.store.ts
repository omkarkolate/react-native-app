// Store setup, kept apart from the slice. Auth is the only Redux slice today.
// When a second feature uses Redux, this file moves to an app-level `store/`
// that combines each feature's reducer; the slice stays where it is.

import { configureStore } from '@reduxjs/toolkit';
import { useDispatch, useSelector } from 'react-redux';
import { authReducer } from './auth.slice';

export const createAuthStore = () =>
  configureStore({ reducer: { auth: authReducer } });

type AuthReduxStore = ReturnType<typeof createAuthStore>;

export const useAppDispatch =
  useDispatch.withTypes<AuthReduxStore['dispatch']>();
export const useAppSelector =
  useSelector.withTypes<ReturnType<AuthReduxStore['getState']>>();
