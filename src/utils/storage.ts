import { Order, Mocktail } from '@/types';
import { db } from '@/lib/firebase';
import { collection, addDoc, getDocs, query, orderBy, doc, setDoc, deleteDoc, onSnapshot } from 'firebase/firestore';

const ORDERS_COLLECTION = 'orders';
const MOCKTAILS_COLLECTION = 'mocktails';

export const saveOrder = async (order: Order): Promise<void> => {
  try {
    await addDoc(collection(db, ORDERS_COLLECTION), order);
  } catch (error) {
    console.error('Error saving order to Firestore:', error);
    // Fallback to localStorage
    const stored = localStorage.getItem('mocktail_orders');
    const orders = stored ? JSON.parse(stored) : [];
    orders.push(order);
    localStorage.setItem('mocktail_orders', JSON.stringify(orders));
  }
};

export const getOrders = async (): Promise<Order[]> => {
  try {
    const q = query(collection(db, ORDERS_COLLECTION), orderBy('timestamp', 'desc'));
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => doc.data() as Order);
  } catch (error) {
    console.error('Error fetching orders from Firestore:', error);
    // Fallback to localStorage
    const stored = localStorage.getItem('mocktail_orders');
    return stored ? JSON.parse(stored) : [];
  }
};

export const generateOrderId = (): string => {
  const timestamp = Date.now();
  const random = Math.floor(Math.random() * 1000);
  return `ORD${timestamp}${random}`;
};

// Mocktail CRUD operations
export const saveMocktail = async (mocktail: Mocktail): Promise<void> => {
  try {
    await setDoc(doc(db, MOCKTAILS_COLLECTION, mocktail.id), mocktail);
  } catch (error) {
    console.error('Error saving mocktail to Firestore:', error);
    // Fallback to localStorage
    const stored = localStorage.getItem('customMocktails');
    const mocktails = stored ? JSON.parse(stored) : [];
    const existingIndex = mocktails.findIndex((m: Mocktail) => m.id === mocktail.id);
    if (existingIndex >= 0) {
      mocktails[existingIndex] = mocktail;
    } else {
      mocktails.push(mocktail);
    }
    localStorage.setItem('customMocktails', JSON.stringify(mocktails));
  }
};

export const getMocktails = async (): Promise<Mocktail[]> => {
  try {
    const q = query(collection(db, MOCKTAILS_COLLECTION), orderBy('name'));
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => doc.data() as Mocktail);
  } catch (error) {
    console.error('Error fetching mocktails from Firestore:', error);
    // Fallback to localStorage
    const stored = localStorage.getItem('customMocktails');
    return stored ? JSON.parse(stored) : [];
  }
};

export const deleteMocktail = async (id: string): Promise<void> => {
  try {
    await deleteDoc(doc(db, MOCKTAILS_COLLECTION, id));
  } catch (error) {
    console.error('Error deleting mocktail from Firestore:', error);
    // Fallback to localStorage
    const stored = localStorage.getItem('customMocktails');
    if (stored) {
      const mocktails = JSON.parse(stored);
      const filtered = mocktails.filter((m: Mocktail) => m.id !== id);
      localStorage.setItem('customMocktails', JSON.stringify(filtered));
    }
  }
};

export const subscribeToMocktails = (callback: (mocktails: Mocktail[]) => void) => {
  try {
    const q = query(collection(db, MOCKTAILS_COLLECTION), orderBy('name'));
    return onSnapshot(q, (querySnapshot) => {
      const mocktails = querySnapshot.docs.map(doc => doc.data() as Mocktail);
      callback(mocktails);
    }, (error) => {
      console.error('Error subscribing to mocktails:', error);
      // Fallback to localStorage polling
      const checkLocalStorage = () => {
        const stored = localStorage.getItem('customMocktails');
        const mocktails = stored ? JSON.parse(stored) : [];
        callback(mocktails);
      };
      checkLocalStorage();
      // Check every 5 seconds as fallback
      const interval = setInterval(checkLocalStorage, 5000);
      return () => clearInterval(interval);
    });
  } catch (error) {
    console.error('Error setting up mocktail subscription:', error);
    // Complete fallback to localStorage
    const checkLocalStorage = () => {
      const stored = localStorage.getItem('customMocktails');
      const mocktails = stored ? JSON.parse(stored) : [];
      callback(mocktails);
    };
    checkLocalStorage();
    const interval = setInterval(checkLocalStorage, 5000);
    return () => clearInterval(interval);
  }
};
