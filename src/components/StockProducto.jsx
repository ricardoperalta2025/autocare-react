import { productoTieneStockCritico } from '../services/productosService.js';

export default function StockProducto({ producto, usarEtiquetaInterna }) {
    const agotado = producto.stock <= 0;
    const critico = productoTieneStockCritico(producto);
    const clase = agotado ? ' agotado' : critico ? ' critico' : '';
    const estado = agotado ? 'Agotado' : critico ? (usarEtiquetaInterna ? 'Stock crítico' : 'Últimas unidades') : 'Disponible';

    return <div className="stock-producto">
        <span className={'stock-badge' + clase}>{estado}</span>
        <small className="text-body-secondary">Stock disponible: {producto.stock}</small>
    </div>;
}
