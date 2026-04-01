'use client'

import { useState, useEffect, useRef } from 'react'
import Editor from '@monaco-editor/react'
import { 
  Send, Plus, Folder, Clock, Code, Play, Save, 
  Copy, Download, ChevronRight, ChevronDown, Search, X,
  Globe, Zap, List, Trash2, Edit2, FolderPlus
} from 'lucide-react'

interface Request {
  id: string
  name: string
  method: string
  url: string
  headers: Record<string, string>
  params: Record<string, string>
  body: string
  auth: {
    type: 'none' | 'bearer' | 'basic' | 'apikey' | 'oauth'
    token?: string
    username?: string
    password?: string
    key?: string
    value?: string
  }
}

interface Collection {
  id: string
  name: string
  requests: Request[]
  expanded: boolean
}

interface Environment {
  id: string
  name: string
  variables: Record<string, string>
}

interface ApiEndpoint {
  method: string
  path: string
  category: string
  description: string
}

const HTTP_METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS', 'HEAD']
const AUTH_TYPES = ['none', 'bearer', 'basic', 'apikey', 'oauth']
const BODY_TYPES = ['JSON', 'XML', 'Form Data', 'Raw']
const CODE_LANGUAGES = ['cURL', 'JavaScript', 'Python', 'PHP', 'Go', 'Ruby']

export default function APIPlaygroundPage() {
  const [method, setMethod] = useState('GET')
  const [url, setUrl] = useState('')
  const [activeTab, setActiveTab] = useState<'params' | 'headers' | 'body' | 'auth'>('params')
  const [params, setParams] = useState<Array<{key: string, value: string}>>([{key: '', value: ''}])
  const [headers, setHeaders] = useState<Array<{key: string, value: string}>>([{key: '', value: ''}])
  const [bodyType, setBodyType] = useState('JSON')
  const [body, setBody] = useState('')
  const [authType, setAuthType] = useState<'none' | 'bearer' | 'basic' | 'apikey' | 'oauth'>('none')
  const [authToken, setAuthToken] = useState('')
  
  const [response, setResponse] = useState<any>(null)
  const [responseTab, setResponseTab] = useState<'body' | 'headers' | 'raw'>('body')
  const [loading, setLoading] = useState(false)
  
  const [collections, setCollections] = useState<Collection[]>([
    {
      id: '1',
      name: 'User API',
      expanded: true,
      requests: [
        { id: '1-1', name: 'Get Users', method: 'GET', url: '/api/users', headers: {}, params: {}, body: '', auth: { type: 'none' } },
        { id: '1-2', name: 'Create User', method: 'POST', url: '/api/users', headers: {}, params: {}, body: '{}', auth: { type: 'bearer' } }
      ]
    }
  ])
  
  const [environments, setEnvironments] = useState<Environment[]>([
    { id: '1', name: 'Development', variables: { baseUrl: 'http://localhost:3000', apiKey: 'dev_key' } },
    { id: '2', name: 'Staging', variables: { baseUrl: 'https://staging.api.com', apiKey: 'staging_key' } },
    { id: '3', name: 'Production', variables: { baseUrl: 'https://api.com', apiKey: 'prod_key' } }
  ])
  const [activeEnv, setActiveEnv] = useState('1')
  
  const [history, setHistory] = useState<Request[]>([])
  const [showCodeGen, setShowCodeGen] = useState(false)
  const [codeLanguage, setCodeLanguage] = useState('cURL')
  
  // API Suggestions
  const [apiEndpoints, setApiEndpoints] = useState<ApiEndpoint[]>([])
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [filteredSuggestions, setFilteredSuggestions] = useState<ApiEndpoint[]>([])
  const urlInputRef = useRef<HTMLInputElement>(null)
  const suggestionsRef = useRef<HTMLDivElement>(null)

  // Database state
  const [loadingCollections, setLoadingCollections] = useState(false)
  const [savingRequest, setSavingRequest] = useState(false)
  const [showSaveDialog, setShowSaveDialog] = useState(false)
  const [showNewCollectionDialog, setShowNewCollectionDialog] = useState(false)
  const [newCollectionName, setNewCollectionName] = useState('')
  const [saveRequestName, setSaveRequestName] = useState('')
  const [selectedCollectionId, setSelectedCollectionId] = useState('')
  const [currentRequestId, setCurrentRequestId] = useState<string | null>(null)

  // Load collections from database
  const loadCollections = async () => {
    setLoadingCollections(true)
    try {
      const res = await fetch('/api/api-playground/collections')
      if (res.ok) {
        const data = await res.json()
        setCollections(data.collections.map((c: any) => ({
          ...c,
          expanded: false,
          requests: c.requests || []
        })))
      }
    } catch (error) {
      console.error('Failed to load collections:', error)
    } finally {
      setLoadingCollections(false)
    }
  }

  // Create new collection
  const createCollection = async () => {
    if (!newCollectionName.trim()) return
    
    try {
      const res = await fetch('/api/api-playground/collections', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newCollectionName })
      })
      
      if (res.ok) {
        await loadCollections()
        setNewCollectionName('')
        setShowNewCollectionDialog(false)
      }
    } catch (error) {
      console.error('Failed to create collection:', error)
      alert('Failed to create collection')
    }
  }

  // Delete collection
  const deleteCollection = async (collectionId: string) => {
    if (!confirm('Delete this collection and all its requests?')) return
    
    try {
      const res = await fetch(`/api/api-playground/collections/${collectionId}`, {
        method: 'DELETE'
      })
      
      if (res.ok) {
        await loadCollections()
      }
    } catch (error) {
      console.error('Failed to delete collection:', error)
      alert('Failed to delete collection')
    }
  }

  // Save current request
  const saveCurrentRequest = async () => {
    if (!saveRequestName.trim() || !selectedCollectionId) {
      alert('Please enter a request name and select a collection')
      return
    }
    
    setSavingRequest(true)
    try {
      const requestData = {
        collection_id: selectedCollectionId,
        name: saveRequestName,
        method,
        url,
        headers: Object.fromEntries(headers.filter(h => h.key && h.value).map(h => [h.key, h.value])),
        params: Object.fromEntries(params.filter(p => p.key && p.value).map(p => [p.key, p.value])),
        body,
        auth: { type: authType, token: authToken }
      }
      
      let res
      if (currentRequestId) {
        // Update existing request
        res = await fetch(`/api/api-playground/requests/${currentRequestId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(requestData)
        })
      } else {
        // Create new request
        res = await fetch('/api/api-playground/requests', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(requestData)
        })
      }
      
      if (res.ok) {
        const data = await res.json()
        setCurrentRequestId(data.request.id)
        await loadCollections()
        setShowSaveDialog(false)
        alert('Request saved successfully!')
      }
    } catch (error) {
      console.error('Failed to save request:', error)
      alert('Failed to save request')
    } finally {
      setSavingRequest(false)
    }
  }

  // Delete request
  const deleteRequest = async (requestId: string) => {
    if (!confirm('Delete this request?')) return
    
    try {
      const res = await fetch(`/api/api-playground/requests/${requestId}`, {
        method: 'DELETE'
      })
      
      if (res.ok) {
        await loadCollections()
        if (currentRequestId === requestId) {
          setCurrentRequestId(null)
        }
      }
    } catch (error) {
      console.error('Failed to delete request:', error)
      alert('Failed to delete request')
    }
  }

  // Load API endpoints
  useEffect(() => {
    fetch('/api/api-playground/endpoints')
      .then(res => res.json())
      .then(data => {
        setApiEndpoints(data.endpoints || [])
      })
      .catch(err => console.error('Failed to load API endpoints:', err))
    
    // Load collections from database
    loadCollections()
  }, [])

  // Filter suggestions based on URL input and method
  useEffect(() => {
    if (!url || url.length < 2) {
      setFilteredSuggestions([])
      return
    }

    const filtered = apiEndpoints.filter(endpoint => {
      const matchesMethod = endpoint.method === method
      const matchesPath = endpoint.path.toLowerCase().includes(url.toLowerCase())
      return matchesMethod && matchesPath
    })

    setFilteredSuggestions(filtered.slice(0, 10)) // Limit to 10 suggestions
  }, [url, method, apiEndpoints])

  // Close suggestions when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        suggestionsRef.current &&
        !suggestionsRef.current.contains(event.target as Node) &&
        urlInputRef.current &&
        !urlInputRef.current.contains(event.target as Node)
      ) {
        setShowSuggestions(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const selectSuggestion = (endpoint: ApiEndpoint) => {
    setUrl(`https://dailyhabitos.online${endpoint.path}`)
    setMethod(endpoint.method)
    setShowSuggestions(false)
  }

  const addParam = () => setParams([...params, {key: '', value: ''}])
  const addHeader = () => setHeaders([...headers, {key: '', value: ''}])
  const removeParam = (index: number) => setParams(params.filter((_, i) => i !== index))
  const removeHeader = (index: number) => setHeaders(headers.filter((_, i) => i !== index))
  
  const updateParam = (index: number, field: 'key' | 'value', value: string) => {
    const newParams = [...params]
    newParams[index][field] = value
    setParams(newParams)
  }
  
  const updateHeader = (index: number, field: 'key' | 'value', value: string) => {
    const newHeaders = [...headers]
    newHeaders[index][field] = value
    setHeaders(newHeaders)
  }

  const copyResponse = () => {
    if (response) {
      const text = responseTab === 'body' 
        ? JSON.stringify(response.body, null, 2)
        : responseTab === 'headers'
        ? JSON.stringify(response.headers, null, 2)
        : JSON.stringify(response, null, 2)
      
      navigator.clipboard.writeText(text)
      alert('Response copied to clipboard!')
    }
  }

  const downloadResponse = () => {
    if (response) {
      const text = JSON.stringify(response.body, null, 2)
      const blob = new Blob([text], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `response-${Date.now()}.json`
      a.click()
      URL.revokeObjectURL(url)
    }
  }

  const sendRequest = async () => {
    if (!url) {
      alert('Please enter a URL')
      return
    }

    setLoading(true)
    const startTime = performance.now()
    
    try {
      // Build query string from params
      const queryParams = params
        .filter(p => p.key && p.value)
        .map(p => `${encodeURIComponent(p.key)}=${encodeURIComponent(p.value)}`)
        .join('&')
      
      const fullUrl = queryParams ? `${url}?${queryParams}` : url
      
      // Build headers
      const requestHeaders: Record<string, string> = {}
      headers.filter(h => h.key && h.value).forEach(h => {
        requestHeaders[h.key] = h.value
      })
      
      // Add auth header
      if (authType === 'bearer' && authToken) {
        requestHeaders['Authorization'] = `Bearer ${authToken}`
      } else if (authType === 'basic') {
        // Basic auth would need username/password
        requestHeaders['Authorization'] = `Basic ${btoa('username:password')}`
      } else if (authType === 'apikey') {
        requestHeaders['X-API-Key'] = authToken
      }
      
      // Build request options
      const options: RequestInit = {
        method,
        headers: requestHeaders,
      }
      
      // Add body for methods that support it
      if (['POST', 'PUT', 'PATCH'].includes(method) && body) {
        options.body = body
        if (!requestHeaders['Content-Type']) {
          requestHeaders['Content-Type'] = 'application/json'
        }
      }
      
      // Make the actual request
      const response = await fetch(fullUrl, options)
      const endTime = performance.now()
      const duration = Math.round(endTime - startTime)
      
      // Get response headers
      const responseHeaders: Record<string, string> = {}
      response.headers.forEach((value, key) => {
        responseHeaders[key] = value
      })
      
      // Get response body
      const contentType = response.headers.get('content-type') || ''
      let responseBody: any
      
      if (contentType.includes('application/json')) {
        try {
          responseBody = await response.json()
        } catch {
          responseBody = await response.text()
        }
      } else if (contentType.includes('text/')) {
        responseBody = await response.text()
      } else {
        responseBody = await response.blob()
      }
      
      // Calculate response size
      const responseText = typeof responseBody === 'string' 
        ? responseBody 
        : JSON.stringify(responseBody)
      const sizeInBytes = new Blob([responseText]).size
      const sizeFormatted = sizeInBytes < 1024 
        ? `${sizeInBytes} B`
        : sizeInBytes < 1024 * 1024
        ? `${(sizeInBytes / 1024).toFixed(1)} KB`
        : `${(sizeInBytes / (1024 * 1024)).toFixed(1)} MB`
      
      setResponse({
        status: response.status,
        statusText: response.statusText,
        time: `${duration}ms`,
        size: sizeFormatted,
        headers: responseHeaders,
        body: responseBody
      })
      
      // Add to history
      const newHistoryItem: Request = {
        id: Date.now().toString(),
        name: `${method} ${url}`,
        method,
        url,
        headers: Object.fromEntries(headers.filter(h => h.key && h.value).map(h => [h.key, h.value])),
        params: Object.fromEntries(params.filter(p => p.key && p.value).map(p => [p.key, p.value])),
        body,
        auth: { type: authType, token: authToken }
      }
      setHistory(prev => [newHistoryItem, ...prev.slice(0, 99)])
      
    } catch (error: any) {
      const endTime = performance.now()
      const duration = Math.round(endTime - startTime)
      
      setResponse({
        status: 0,
        statusText: 'Network Error',
        time: `${duration}ms`,
        size: '0 B',
        headers: {},
        body: {
          error: true,
          message: error.message || 'Failed to fetch',
          details: 'Check if the URL is correct and the server is accessible. CORS errors may occur for cross-origin requests.'
        }
      })
    } finally {
      setLoading(false)
    }
  }

  const loadRequest = (request: Request) => {
    setMethod(request.method)
    setUrl(request.url)
    setParams(Object.entries(request.params).map(([key, value]) => ({ key, value })))
    setHeaders(Object.entries(request.headers).map(([key, value]) => ({ key, value })))
    setBody(request.body)
    setAuthType(request.auth.type)
    setAuthToken(request.auth.token || '')
    setCurrentRequestId(request.id)
    setSaveRequestName(request.name)
  }

  const generateCode = () => {
    const queryString = params
      .filter(p => p.key && p.value)
      .map(p => `${p.key}=${p.value}`)
      .join('&')
    const fullUrl = queryString ? `${url}?${queryString}` : url
    
    const codes: Record<string, string> = {
      'cURL': `curl -X ${method} '${fullUrl}' \\
${headers.filter(h => h.key && h.value).map(h => `  -H '${h.key}: ${h.value}' \\`).join('\n')}
${authType === 'bearer' && authToken ? `  -H 'Authorization: Bearer ${authToken}' \\` : ''}
${body ? `  -d '${body}'` : ''}`,
      
      'JavaScript': `fetch('${fullUrl}', {
  method: '${method}',
  headers: {
${headers.filter(h => h.key && h.value).map(h => `    '${h.key}': '${h.value}',`).join('\n')}
${authType === 'bearer' && authToken ? `    'Authorization': 'Bearer ${authToken}',` : ''}
  },
${body ? `  body: JSON.stringify(${body})` : ''}
})
.then(res => res.json())
.then(data => console.log(data))
.catch(err => console.error(err))`,
      
      'Python': `import requests

headers = {
${headers.filter(h => h.key && h.value).map(h => `    '${h.key}': '${h.value}',`).join('\n')}
${authType === 'bearer' && authToken ? `    'Authorization': f'Bearer ${authToken}',` : ''}
}

response = requests.${method.toLowerCase()}(
    '${fullUrl}',
    headers=headers,
${body ? `    json=${body}` : ''}
)
print(response.json())`,
      
      'PHP': `<?php
$ch = curl_init();

curl_setopt($ch, CURLOPT_URL, '${fullUrl}');
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
curl_setopt($ch, CURLOPT_CUSTOMREQUEST, '${method}');

$headers = [
${headers.filter(h => h.key && h.value).map(h => `    '${h.key}: ${h.value}',`).join('\n')}
${authType === 'bearer' && authToken ? `    'Authorization: Bearer ${authToken}',` : ''}
];
curl_setopt($ch, CURLOPT_HTTPHEADER, $headers);

${body ? `curl_setopt($ch, CURLOPT_POSTFIELDS, '${body}');` : ''}

$response = curl_exec($ch);
curl_close($ch);

echo $response;
?>`,
      
      'Go': `package main

import (
    "bytes"
    "fmt"
    "io/ioutil"
    "net/http"
)

func main() {
${body ? `    body := []byte(\`${body}\`)` : '    var body []byte'}
    
    req, err := http.NewRequest("${method}", "${fullUrl}", ${body ? 'bytes.NewBuffer(body)' : 'nil'})
    if err != nil {
        panic(err)
    }
    
${headers.filter(h => h.key && h.value).map(h => `    req.Header.Set("${h.key}", "${h.value}")`).join('\n')}
${authType === 'bearer' && authToken ? `    req.Header.Set("Authorization", "Bearer ${authToken}")` : ''}
    
    client := &http.Client{}
    resp, err := client.Do(req)
    if err != nil {
        panic(err)
    }
    defer resp.Body.Close()
    
    respBody, _ := ioutil.ReadAll(resp.Body)
    fmt.Println(string(respBody))
}`,
      
      'Ruby': `require 'net/http'
require 'json'

uri = URI('${fullUrl}')
http = Net::HTTP.new(uri.host, uri.port)
http.use_ssl = true if uri.scheme == 'https'

request = Net::HTTP::${method.charAt(0) + method.slice(1).toLowerCase()}.new(uri)
${headers.filter(h => h.key && h.value).map(h => `request['${h.key}'] = '${h.value}'`).join('\n')}
${authType === 'bearer' && authToken ? `request['Authorization'] = 'Bearer ${authToken}'` : ''}
${body ? `request.body = '${body}'` : ''}

response = http.request(request)
puts response.body`
    }
    return codes[codeLanguage] || codes['cURL']
  }

  return (
    <div className="h-[calc(100vh-4rem)] flex">
      {/* Collections Sidebar */}
      <div className="w-64 border-r border-border bg-card flex flex-col">
        <div className="p-4 border-b border-border">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold text-foreground">Collections</h2>
            <button 
              onClick={() => setShowNewCollectionDialog(true)}
              className="p-1 hover:bg-surface rounded"
              title="New Collection"
            >
              <FolderPlus className="h-4 w-4" />
            </button>
          </div>
          <div className="relative">
            <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-4 w-4 text-foreground-muted" />
            <input
              type="text"
              placeholder="Search..."
              className="w-full pl-8 pr-3 py-1.5 text-sm rounded border border-border bg-background"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-2">
          {loadingCollections ? (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
            </div>
          ) : collections.length === 0 ? (
            <div className="text-center py-8 text-foreground-muted text-sm">
              <Folder className="h-8 w-8 mx-auto mb-2 opacity-50" />
              <p>No collections yet</p>
              <button
                onClick={() => setShowNewCollectionDialog(true)}
                className="mt-2 text-primary hover:underline text-xs"
              >
                Create your first collection
              </button>
            </div>
          ) : (
            collections.map(collection => (
              <div key={collection.id} className="mb-2">
                <div className="flex items-center gap-1 group">
                  <button
                    onClick={() => {
                      const newCollections = collections.map(c =>
                        c.id === collection.id ? { ...c, expanded: !c.expanded } : c
                      )
                      setCollections(newCollections)
                    }}
                    className="flex items-center gap-2 flex-1 p-2 hover:bg-surface rounded text-sm"
                  >
                    {collection.expanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                    <Folder className="h-4 w-4 text-amber-400" />
                    <span className="flex-1 text-left">{collection.name}</span>
                    <span className="text-xs text-foreground-muted">{collection.requests?.length || 0}</span>
                  </button>
                  <button
                    onClick={() => deleteCollection(collection.id)}
                    className="p-1 hover:bg-red-500/20 rounded opacity-0 group-hover:opacity-100 transition-opacity"
                    title="Delete collection"
                  >
                    <Trash2 className="h-3 w-3 text-red-400" />
                  </button>
                </div>
                {collection.expanded && (
                  <div className="ml-6 space-y-1">
                    {collection.requests && collection.requests.length > 0 ? (
                      collection.requests.map(req => (
                        <div key={req.id} className="flex items-center gap-1 group">
                          <button
                            onClick={() => loadRequest(req)}
                            className="flex items-center gap-2 flex-1 p-2 hover:bg-surface rounded text-sm"
                          >
                            <span className={`text-xs font-mono px-1.5 py-0.5 rounded ${
                              req.method === 'GET' ? 'bg-green-500/20 text-green-400' :
                              req.method === 'POST' ? 'bg-blue-500/20 text-blue-400' :
                              req.method === 'PUT' ? 'bg-amber-500/20 text-amber-400' :
                              req.method === 'DELETE' ? 'bg-red-500/20 text-red-400' :
                              'bg-gray-500/20 text-gray-400'
                            }`}>
                              {req.method}
                            </span>
                            <span className="flex-1 text-left truncate">{req.name}</span>
                          </button>
                          <button
                            onClick={() => deleteRequest(req.id)}
                            className="p-1 hover:bg-red-500/20 rounded opacity-0 group-hover:opacity-100 transition-opacity"
                            title="Delete request"
                          >
                            <Trash2 className="h-3 w-3 text-red-400" />
                          </button>
                        </div>
                      ))
                    ) : (
                      <p className="text-xs text-foreground-muted p-2">No requests</p>
                    )}
                  </div>
                )}
              </div>
            ))
          )}
        </div>

        <div className="p-2 border-t border-border">
          <button className="flex items-center gap-2 w-full p-2 hover:bg-surface rounded text-sm">
            <Clock className="h-4 w-4" />
            <span>History</span>
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col">
        {/* Request Builder */}
        <div className="flex-1 flex flex-col border-b border-border">
          <div className="p-4 border-b border-border bg-card">
            <div className="flex items-center gap-2 mb-3 relative">
              <select
                value={method}
                onChange={(e) => setMethod(e.target.value)}
                className="px-3 py-2 rounded border border-border bg-background font-mono text-sm"
              >
                {HTTP_METHODS.map(m => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
              <div className="flex-1 relative">
                <input
                  ref={urlInputRef}
                  type="text"
                  value={url}
                  onChange={(e) => {
                    setUrl(e.target.value)
                    setShowSuggestions(true)
                  }}
                  onFocus={() => setShowSuggestions(true)}
                  placeholder="Enter request URL or start typing to see suggestions..."
                  className="w-full px-3 py-2 rounded border border-border bg-background"
                />
                
                {/* API Suggestions Dropdown */}
                {showSuggestions && filteredSuggestions.length > 0 && (
                  <div
                    ref={suggestionsRef}
                    className="absolute top-full left-0 right-0 mt-1 bg-card border border-border rounded-lg shadow-lg max-h-96 overflow-y-auto z-50"
                  >
                    <div className="p-2 border-b border-border bg-surface/50">
                      <div className="flex items-center gap-2 text-xs text-foreground-muted">
                        <List className="h-3 w-3" />
                        <span>{filteredSuggestions.length} {method} API{filteredSuggestions.length !== 1 ? 's' : ''} found</span>
                      </div>
                    </div>
                    {filteredSuggestions.map((endpoint, index) => (
                      <button
                        key={index}
                        onClick={() => selectSuggestion(endpoint)}
                        className="w-full px-3 py-2 text-left hover:bg-surface border-b border-border last:border-b-0 transition-colors"
                      >
                        <div className="flex items-center gap-2 mb-1">
                          <span className={`text-xs font-mono px-1.5 py-0.5 rounded ${
                            endpoint.method === 'GET' ? 'bg-green-500/20 text-green-400' :
                            endpoint.method === 'POST' ? 'bg-blue-500/20 text-blue-400' :
                            endpoint.method === 'PUT' ? 'bg-amber-500/20 text-amber-400' :
                            endpoint.method === 'PATCH' ? 'bg-purple-500/20 text-purple-400' :
                            endpoint.method === 'DELETE' ? 'bg-red-500/20 text-red-400' :
                            'bg-gray-500/20 text-gray-400'
                          }`}>
                            {endpoint.method}
                          </span>
                          <span className="font-mono text-sm">{endpoint.path}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs px-1.5 py-0.5 rounded bg-primary/10 text-primary">
                            {endpoint.category}
                          </span>
                          <span className="text-xs text-foreground-muted">{endpoint.description}</span>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <button
                onClick={sendRequest}
                disabled={loading}
                className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded hover:bg-primary/90 disabled:opacity-50"
              >
                {loading ? <Zap className="h-4 w-4 animate-pulse" /> : <Send className="h-4 w-4" />}
                Send
              </button>
              <button 
                onClick={() => {
                  setShowSaveDialog(true)
                  if (!selectedCollectionId && collections.length > 0) {
                    setSelectedCollectionId(collections[0].id)
                  }
                }}
                className="p-2 hover:bg-surface rounded"
                title="Save request"
              >
                <Save className="h-4 w-4" />
              </button>
              <button
                onClick={() => setShowCodeGen(!showCodeGen)}
                className="p-2 hover:bg-surface rounded"
              >
                <Code className="h-4 w-4" />
              </button>
            </div>

            {/* Environment Selector */}
            <div className="flex items-center gap-2">
              <Globe className="h-4 w-4 text-foreground-muted" />
              <select
                value={activeEnv}
                onChange={(e) => setActiveEnv(e.target.value)}
                className="px-2 py-1 text-sm rounded border border-border bg-background"
              >
                {environments.map(env => (
                  <option key={env.id} value={env.id}>{env.name}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Tabs */}
          <div className="flex border-b border-border bg-card">
            {(['params', 'headers', 'body', 'auth'] as const).map(tab => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
                  activeTab === tab
                    ? 'border-primary text-primary'
                    : 'border-transparent text-foreground-muted hover:text-foreground'
                }`}
              >
                {tab.charAt(0).toUpperCase() + tab.slice(1)}
              </button>
            ))}
          </div>

          {/* Tab Content */}
          <div className="flex-1 overflow-y-auto p-4">
            {activeTab === 'params' && (
              <div className="space-y-2">
                {params.map((param, index) => (
                  <div key={index} className="flex gap-2">
                    <input
                      type="text"
                      value={param.key}
                      onChange={(e) => updateParam(index, 'key', e.target.value)}
                      placeholder="Key"
                      className="flex-1 px-3 py-2 rounded border border-border bg-background text-sm"
                    />
                    <input
                      type="text"
                      value={param.value}
                      onChange={(e) => updateParam(index, 'value', e.target.value)}
                      placeholder="Value"
                      className="flex-1 px-3 py-2 rounded border border-border bg-background text-sm"
                    />
                    <button 
                      onClick={() => removeParam(index)}
                      className="p-2 hover:bg-surface rounded"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ))}
                <button
                  onClick={addParam}
                  className="text-sm text-primary hover:underline"
                >
                  + Add Parameter
                </button>
              </div>
            )}

            {activeTab === 'headers' && (
              <div className="space-y-2">
                {headers.map((header, index) => (
                  <div key={index} className="flex gap-2">
                    <input
                      type="text"
                      value={header.key}
                      onChange={(e) => updateHeader(index, 'key', e.target.value)}
                      placeholder="Header"
                      className="flex-1 px-3 py-2 rounded border border-border bg-background text-sm"
                    />
                    <input
                      type="text"
                      value={header.value}
                      onChange={(e) => updateHeader(index, 'value', e.target.value)}
                      placeholder="Value"
                      className="flex-1 px-3 py-2 rounded border border-border bg-background text-sm"
                    />
                    <button 
                      onClick={() => removeHeader(index)}
                      className="p-2 hover:bg-surface rounded"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ))}
                <button
                  onClick={addHeader}
                  className="text-sm text-primary hover:underline"
                >
                  + Add Header
                </button>
              </div>
            )}

            {activeTab === 'body' && (
              <div className="space-y-3">
                <div className="flex gap-2">
                  {BODY_TYPES.map(type => (
                    <button
                      key={type}
                      onClick={() => setBodyType(type)}
                      className={`px-3 py-1.5 text-sm rounded ${
                        bodyType === type
                          ? 'bg-primary text-white'
                          : 'bg-surface text-foreground-muted hover:text-foreground'
                      }`}
                    >
                      {type}
                    </button>
                  ))}
                </div>
                <div className="border border-border rounded overflow-hidden">
                  <Editor
                    height="300px"
                    language={bodyType === 'JSON' ? 'json' : bodyType === 'XML' ? 'xml' : 'plaintext'}
                    value={body}
                    onChange={(value) => setBody(value || '')}
                    theme="vs-dark"
                    options={{
                      minimap: { enabled: false },
                      fontSize: 13,
                      lineNumbers: 'on',
                      scrollBeyondLastLine: false,
                      automaticLayout: true,
                      tabSize: 2,
                      wordWrap: 'on',
                      formatOnPaste: true,
                      formatOnType: true,
                    }}
                  />
                </div>
              </div>
            )}

            {activeTab === 'auth' && (
              <div className="space-y-4">
                <select
                  value={authType}
                  onChange={(e) => setAuthType(e.target.value as any)}
                  className="px-3 py-2 rounded border border-border bg-background"
                >
                  {AUTH_TYPES.map(type => (
                    <option key={type} value={type}>
                      {type.charAt(0).toUpperCase() + type.slice(1)}
                    </option>
                  ))}
                </select>

                {authType === 'bearer' && (
                  <div>
                    <label className="block text-sm font-medium mb-2">Token</label>
                    <input
                      type="text"
                      value={authToken}
                      onChange={(e) => setAuthToken(e.target.value)}
                      placeholder="Enter bearer token"
                      className="w-full px-3 py-2 rounded border border-border bg-background"
                    />
                  </div>
                )}

                {authType === 'basic' && (
                  <div className="space-y-3">
                    <div>
                      <label className="block text-sm font-medium mb-2">Username</label>
                      <input
                        type="text"
                        placeholder="Enter username"
                        className="w-full px-3 py-2 rounded border border-border bg-background"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-2">Password</label>
                      <input
                        type="password"
                        placeholder="Enter password"
                        className="w-full px-3 py-2 rounded border border-border bg-background"
                      />
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Response Viewer */}
        <div className="flex-1 flex flex-col bg-card">
          <div className="flex items-center justify-between p-4 border-b border-border">
            <div className="flex items-center gap-4">
              <h3 className="font-semibold">Response</h3>
              {response && (
                <>
                  <span className={`px-2 py-1 rounded text-sm font-mono ${
                    response.status >= 200 && response.status < 300 ? 'bg-green-500/20 text-green-400' :
                    response.status >= 400 ? 'bg-red-500/20 text-red-400' :
                    'bg-amber-500/20 text-amber-400'
                  }`}>
                    {response.status} {response.statusText}
                  </span>
                  <span className="text-sm text-foreground-muted">{response.time}</span>
                  <span className="text-sm text-foreground-muted">{response.size}</span>
                </>
              )}
            </div>
            {response && (
              <div className="flex gap-2">
                <button 
                  onClick={copyResponse}
                  className="p-2 hover:bg-surface rounded"
                  title="Copy response"
                >
                  <Copy className="h-4 w-4" />
                </button>
                <button 
                  onClick={downloadResponse}
                  className="p-2 hover:bg-surface rounded"
                  title="Download response"
                >
                  <Download className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>

          {response ? (
            <>
              <div className="flex border-b border-border">
                {(['body', 'headers', 'raw'] as const).map(tab => (
                  <button
                    key={tab}
                    onClick={() => setResponseTab(tab)}
                    className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
                      responseTab === tab
                        ? 'border-primary text-primary'
                        : 'border-transparent text-foreground-muted hover:text-foreground'
                    }`}
                  >
                    {tab.charAt(0).toUpperCase() + tab.slice(1)}
                  </button>
                ))}
              </div>

              <div className="flex-1 overflow-y-auto p-4">
                {responseTab === 'body' && (
                  <pre className="text-sm font-mono">
                    {JSON.stringify(response.body, null, 2)}
                  </pre>
                )}
                {responseTab === 'headers' && (
                  <div className="space-y-2">
                    {Object.entries(response.headers).map(([key, value]) => (
                      <div key={key} className="flex gap-4 text-sm">
                        <span className="font-mono text-foreground-muted">{key}:</span>
                        <span className="font-mono">{value as string}</span>
                      </div>
                    ))}
                  </div>
                )}
                {responseTab === 'raw' && (
                  <pre className="text-sm font-mono">
                    {JSON.stringify(response, null, 2)}
                  </pre>
                )}
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-foreground-muted">
              <div className="text-center">
                <Send className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>Send a request to see the response</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Code Generator Modal */}
      {showCodeGen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-card border border-border rounded-xl w-full max-w-2xl max-h-[80vh] flex flex-col">
            <div className="flex items-center justify-between p-4 border-b border-border">
              <h3 className="font-semibold">Code Generator</h3>
              <button onClick={() => setShowCodeGen(false)} className="p-1 hover:bg-surface rounded">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="p-4 border-b border-border">
              <select
                value={codeLanguage}
                onChange={(e) => setCodeLanguage(e.target.value)}
                className="px-3 py-2 rounded border border-border bg-background"
              >
                {CODE_LANGUAGES.map(lang => (
                  <option key={lang} value={lang}>{lang}</option>
                ))}
              </select>
            </div>
            <div className="flex-1 overflow-y-auto p-4">
              <pre className="text-sm font-mono bg-background p-4 rounded border border-border">
                {generateCode()}
              </pre>
            </div>
            <div className="p-4 border-t border-border flex justify-end">
              <button 
                onClick={() => {
                  navigator.clipboard.writeText(generateCode())
                  alert('Code copied to clipboard!')
                }}
                className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded hover:bg-primary/90"
              >
                <Copy className="h-4 w-4" />
                Copy Code
              </button>
            </div>
          </div>
        </div>
      )}

      {/* New Collection Dialog */}
      {showNewCollectionDialog && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-card border border-border rounded-xl w-full max-w-md">
            <div className="flex items-center justify-between p-4 border-b border-border">
              <h3 className="font-semibold">New Collection</h3>
              <button onClick={() => setShowNewCollectionDialog(false)} className="p-1 hover:bg-surface rounded">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="p-4">
              <label className="block text-sm font-medium mb-2">Collection Name</label>
              <input
                type="text"
                value={newCollectionName}
                onChange={(e) => setNewCollectionName(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && createCollection()}
                placeholder="e.g., User API, Auth Endpoints"
                className="w-full px-3 py-2 rounded border border-border bg-background"
                autoFocus
              />
            </div>
            <div className="p-4 border-t border-border flex justify-end gap-2">
              <button
                onClick={() => setShowNewCollectionDialog(false)}
                className="px-4 py-2 rounded hover:bg-surface"
              >
                Cancel
              </button>
              <button
                onClick={createCollection}
                disabled={!newCollectionName.trim()}
                className="px-4 py-2 bg-primary text-white rounded hover:bg-primary/90 disabled:opacity-50"
              >
                Create
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Save Request Dialog */}
      {showSaveDialog && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-card border border-border rounded-xl w-full max-w-md">
            <div className="flex items-center justify-between p-4 border-b border-border">
              <h3 className="font-semibold">{currentRequestId ? 'Update' : 'Save'} Request</h3>
              <button onClick={() => setShowSaveDialog(false)} className="p-1 hover:bg-surface rounded">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="p-4 space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">Request Name</label>
                <input
                  type="text"
                  value={saveRequestName}
                  onChange={(e) => setSaveRequestName(e.target.value)}
                  placeholder="e.g., Get User Profile"
                  className="w-full px-3 py-2 rounded border border-border bg-background"
                  autoFocus
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Collection</label>
                {collections.length === 0 ? (
                  <div className="text-sm text-foreground-muted">
                    <p className="mb-2">No collections available.</p>
                    <button
                      onClick={() => {
                        setShowSaveDialog(false)
                        setShowNewCollectionDialog(true)
                      }}
                      className="text-primary hover:underline"
                    >
                      Create a collection first
                    </button>
                  </div>
                ) : (
                  <select
                    value={selectedCollectionId}
                    onChange={(e) => setSelectedCollectionId(e.target.value)}
                    className="w-full px-3 py-2 rounded border border-border bg-background"
                  >
                    {collections.map(collection => (
                      <option key={collection.id} value={collection.id}>
                        {collection.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </div>
            <div className="p-4 border-t border-border flex justify-end gap-2">
              <button
                onClick={() => setShowSaveDialog(false)}
                className="px-4 py-2 rounded hover:bg-surface"
              >
                Cancel
              </button>
              <button
                onClick={saveCurrentRequest}
                disabled={!saveRequestName.trim() || !selectedCollectionId || savingRequest}
                className="px-4 py-2 bg-primary text-white rounded hover:bg-primary/90 disabled:opacity-50 flex items-center gap-2"
              >
                {savingRequest && <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>}
                {currentRequestId ? 'Update' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
