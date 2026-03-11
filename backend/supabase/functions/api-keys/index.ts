// Supabase Edge Function: API Key 管理
// 路径: supabase/functions/api-keys/index.ts

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { createCipheriv, randomBytes, scrypt } from 'https://deno.land/std@0.168.0/node/crypto.ts'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

// 简单加密函数 (实际使用时应使用更安全的方式)
async function encrypt(text: string, key: string): Promise<string> {
  const encoder = new TextEncoder()
  const keyBuffer = encoder.encode(key.slice(0, 32))
  const iv = randomBytes(16)
  const cipher = await createCipheriv('aes-256-cbc', keyBuffer, iv)
  const encrypted = cipher.update(encoder.encode(text), 'utf8', 'hex') + cipher.final('hex')
  return iv.toString('hex') + ':' + encrypted
}

async function decrypt(encrypted: string, key: string): Promise<string> {
  const encoder = new TextEncoder()
  const [ivHex, encryptedText] = encrypted.split(':')
  const iv = new Uint8Array(ivHex.match(/.{1,2}/g)!.map(byte => parseInt(byte, 16)))
  const keyBuffer = encoder.encode(key.slice(0, 32))
  const decipher = await createCipheriv('aes-256-cbc', keyBuffer, iv)
  return decipher.update(encryptedText, 'hex', 'utf8') + decipher.final('utf8')
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const encryptionKey = Deno.env.get('ENCRYPTION_KEY') || 'default-key-change-in-production'

    const supabase = createClient(supabaseUrl, supabaseKey)

    // 获取 Authorization header
    const authHeader = req.headers.get('Authorization')
    if (!authHeader) {
      throw new Error('No authorization header')
    }

    // 验证用户
    const { data: { user }, error: userError } = await supabase.auth.getUser(
      authHeader.replace('Bearer ', '')
    )
    if (userError || !user) {
      throw new Error('Invalid user')
    }

    const { action, api_key, service } = await req.json()

    if (action === 'save') {
      // 加密并保存 API Key
      const encryptedKey = await encrypt(api_key, encryptionKey)

      const { data, error } = await supabase
        .from('api_keys')
        .upsert({
          user_id: user.id,
          encrypted_key: encryptedKey,
          service,
          created_at: new Date().toISOString()
        }, {
          onConflict: 'user_id,service'
        })
        .select()

      if (error) throw error

      return new Response(
        JSON.stringify({ success: true, service }),
        {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 200,
        }
      )
    } else if (action === 'list') {
      // 列出用户的 API Keys (不返回明文)
      const { data, error } = await supabase
        .from('api_keys')
        .select('service, created_at')
        .eq('user_id', user.id)

      if (error) throw error

      return new Response(
        JSON.stringify({ keys: data }),
        {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 200,
        }
      )
    } else if (action === 'delete') {
      // 删除 API Key
      const { error } = await supabase
        .from('api_keys')
        .delete()
        .eq('user_id', user.id)
        .eq('service', service)

      if (error) throw error

      return new Response(
        JSON.stringify({ success: true }),
        {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 200,
        }
      )
    }

    throw new Error('Invalid action')
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400,
      }
    )
  }
})
