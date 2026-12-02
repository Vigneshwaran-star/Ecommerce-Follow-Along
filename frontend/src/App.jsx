import { useEffect } from 'react';
import { useDispatch } from 'react-redux';
import axios from './axiosConfig';
import { setemail } from './store/userActions';
import { BrowserRouter,Routes,Route } from 'react-router-dom';
import {LoginPage,SignupPage,Home,CreateProduct, MyProducts, Cart, ProductDetails, Profile, CreateAddress, SelectAddress, OrderConfirmation, MyOrdersPage} from "./Routes";
import "./App.css";

const App = () => {
  const dispatch = useDispatch();
  useEffect(() => {
    const controller = new AbortController();
    axios.get('/api/v2/user/profile', { signal: controller.signal })
      .then(({ data }) => dispatch(setemail(data.user.email)))
      .catch((error) => {
        if (!controller.signal.aborted && error.response?.status !== 401) {
          console.error('Could not restore session:', error);
        }
      });
    return () => controller.abort();
  }, [dispatch]);

  return (
    <BrowserRouter>
      <Routes>
        <Route path='/' element={<Home/>}/>
        <Route path='/login' element={<LoginPage/>}/>
        <Route path="/signup" element={<SignupPage />} />
        <Route path="/create-product" element={<CreateProduct />} />
        <Route path="/create-product/:id" element={<CreateProduct />} />
        <Route path="/my-products" element={<MyProducts />} />
        <Route path="/cart" element={<Cart />} />
        <Route path="/product/:id" element={<ProductDetails />} />
        <Route path="/profile" element={<Profile />} />
        <Route path='/create-address' element={<CreateAddress />} />
        <Route path="/select-address" element={<SelectAddress />} />
        <Route path="/order-confirmation" element={<OrderConfirmation />} />
        <Route path="/myorders" element={<MyOrdersPage />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
