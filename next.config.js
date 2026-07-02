/** @type {import('next').NextConfig} */

module.exports = {
  experimental: {
  middlewareClientMaxBodySize: '250mb', 
  
    serverActions: {
      //bodySizeLimit: '250mb'
       
    },
  },
}
