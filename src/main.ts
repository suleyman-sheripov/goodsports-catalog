import './utilities.css';
import { startStorefront } from './storefront.js';

// Wait for the deferred catalog snapshots as well as the page shell.
if (document.readyState === 'complete') startStorefront();
else document.addEventListener('DOMContentLoaded', startStorefront, { once: true });
