const path = require("path")
const postTemplate = path.resolve(`./src/templates/post.tsx`)

// Frontmatter `date` is a plain ISO string (YYYY-MM-DD) that sorts correctly
// as a string. Pin it to String so Gatsby doesn't infer it as a Date scalar
// (which would timezone-shift the rendered date and the RSS feed).
exports.createSchemaCustomization = ({ actions }) => {
  const { createTypes } = actions
  createTypes(`type MdxFrontmatter { date: String! }`)
}

// Rough reading time in minutes from the raw MDX body (frontmatter stripped).
function computeTimeToRead(rawBody) {
  if (typeof rawBody !== "string") return null
  const body = rawBody.replace(/^---[\s\S]*?---\s*/, "").trim()
  const words = body ? body.split(/\s+/).filter(Boolean).length : 0
  return Math.max(1, Math.ceil(words / 200))
}

exports.onCreateNode = ({ node, actions }) => {
  if (node.internal.type !== "Mdx") return

  const timeToRead = computeTimeToRead(node.rawBody)
  if (timeToRead !== null) {
    actions.createNodeField({ node, name: "timeToRead", value: timeToRead })
  }
}

exports.createPages = async ({ graphql, actions, reporter }) => {
  const { createPage } = actions

  const result = await graphql(`
    query {
      allMdx(sort: { fields: [frontmatter___date, frontmatter___title], order: [DESC, ASC] }) {
        nodes {
          id
          frontmatter {
            slug
            title
          }
          internal {
            contentFilePath
          }
        }
      }
    }
  `)

  if (result.errors) {
    reporter.panicOnBuild("Error loading MDX result", result.errors)
  }

  const posts = result.data.allMdx.nodes

  posts.forEach((node, i) => {
    createPage({
      path: `content/${node.frontmatter.slug}`,
      component: `${postTemplate}?__contentFilePath=${node.internal.contentFilePath}`,
      context: {
        id: node.id,
        newer: i > 0 ? { slug: posts[i - 1].frontmatter.slug, title: posts[i - 1].frontmatter.title } : null,
        older: i < posts.length - 1 ? { slug: posts[i + 1].frontmatter.slug, title: posts[i + 1].frontmatter.title } : null,
      },
    })
  })
}
