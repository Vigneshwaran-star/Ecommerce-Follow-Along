// import axios from 'axios';
 
//  const instance = axios.create({
//      baseURL: 'http://localhost:8000', // your server
//      withCredentials: true, // crucial for sending cookies
//  });
 
//  export default instance;


import axios from 'axios';

const defaultApiUrl = import.meta.env.DEV ? 'http://localhost:8000' : '';
const apiBaseUrl = (import.meta.env.VITE_API_URL || defaultApiUrl).replace(/\/$/, '');

export function mediaUrl(imagePath) {
    if (!imagePath) return undefined;
    if (/^https?:\/\//i.test(imagePath)) return imagePath;
    return `${apiBaseUrl}/${imagePath.replace(/^\/+/, '')}`;
}

const instance = axios.create({
    baseURL: apiBaseUrl,
    withCredentials: true,
});

export default instance;
