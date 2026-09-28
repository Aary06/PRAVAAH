# Regional basemap

`region-basemap.json` contains generalized country geometry from Natural Earth, a public-domain dataset.

Source: https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_110m_admin_0_countries.geojson

Terms: https://www.naturalearthdata.com/about/terms-of-use/

24 features relevant to the South Asian regional view are retained. Properties are reduced to display name and country code; coordinates are rounded to four decimal places. These generalized boundaries are visualization context, not authoritative borders, routing geometry, or terrain data.

The overview renders these local vectors without requesting external tiles. Detailed interactive maps may load the standard OpenStreetMap raster tiles with visible attribution and normal browser caching. No bulk prefetch, server proxy, custom user-agent, or API key is used. Follow https://operations.osmfoundation.org/policies/tiles/ for public deployments and use an appropriate hosted tile provider for higher traffic.
