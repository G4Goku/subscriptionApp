import * as endPoint from './enpoint_helper'
import { APIClient } from './api_method'

const api = new APIClient();

// account
export const login = (data) => api.create(endPoint.LOGIN, data)
export const register = (data) => api.create(endPoint.REGISTER, data)
export const getMe = () => api.get(endPoint.ME)

// membership and billing
export const listPrice = () => api.get(endPoint.LIST_PRICES)
export const createSubscription = (data) => api.create(endPoint.CREATE_SUBSCRIPTION, data)
export const confirmSubscription = (data) => api.create(endPoint.CONFIRM_SUBSCRIPTION, data)
export const getSubscriptionStatus = () => api.get(endPoint.SUBSCRIPTION_STATUS)
export const openBillingPortal = (flow) => api.create(endPoint.BILLING_PORTAL, { flow })
export const listInvoices = () => api.get(endPoint.INVOICES)

// catalogue
export const listMovies = (row) => api.get(endPoint.LIST_MOVIES, { row })
export const searchTitles = (query) => api.get(endPoint.SEARCH, { query })
export const getTitleDetails = (mediaType, id) => api.get(`${endPoint.TITLE_DETAILS}/${mediaType}/${id}`)

// my list
export const getMyList = () => api.get(endPoint.MY_LIST)
export const addToMyList = (item) => api.create(endPoint.MY_LIST, item)
export const removeFromMyList = (mediaType, id) => api.delete(`${endPoint.MY_LIST}/${mediaType}/${id}`)
